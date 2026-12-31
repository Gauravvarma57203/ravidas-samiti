import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Account } from "./account";
import { db } from "./db";

const hash = (s: string) => createHash("sha256").update(s).digest();
const hex = (s: string) => hash(s).toString("hex");
const https = async () => (await headers()).get("x-forwarded-proto") === "https";

// ---- Samiti staff. The main admin uses ADMIN_PASSWORD; everyone else has a personal login. ----
export type Role = "super" | "national" | "state" | "district" | "ward";
export type Staff = { id: string | null; role: Role; name: string; state: string; district: string; mustChange: boolean };
const COOKIE = "admin", HOURS = 12;
const password = () => {
  const p = process.env.ADMIN_PASSWORD;
  if (!p || p.length < 12) throw new Error("ADMIN_PASSWORD is missing or shorter than 12 characters");
  return p;
};
// Signed with the password, so changing the password ends every open session.
const sign = (exp: string) => createHmac("sha256", hash(`session:${password()}`)).update(exp).digest("hex");
export const passwordOk = (given: string) => timingSafeEqual(hash(given), hash(password()));

const setAdmin = async (value: string) => (await cookies()).set(COOKIE, value, { httpOnly: true, sameSite: "strict", secure: await https(), path: "/admin", maxAge: HOURS * 3600 });
export async function startSession() {
  const exp = String(Date.now() + HOURS * 3_600_000);
  await setAdmin(`${exp}.${sign(exp)}`);
}
async function newSession(column: "staff_id" | `${Account}_id`, id: string, hours: number) {
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from session where expires_at < now()");
  // Only a hash is stored, so a copy of the database cannot be used to log in.
  await db.query(`insert into session (token_hash, ${column}, expires_at) values ($1, $2, now() + make_interval(hours => $3))`, [hex(token), id, hours]);
  return token;
}
export const startStaff = async (id: string) => setAdmin(`s.${await newSession("staff_id", id, HOURS)}`);

export async function staff(): Promise<Staff | null> {
  const [a, b] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!a || !b) return null;
  if (a === "s") {
    const { rows } = await db.query(`select s.id, s.role, s.name, s.state, s.district, s.must_change as "mustChange" from session x join staff s on s.id = x.staff_id where x.token_hash = $1 and x.expires_at > now() and s.active`, [hex(b)]);
    return rows[0] ?? null;
  }
  if (!/^[0-9a-f]{64}$/.test(b) || !(Number(a) > Date.now()) || !timingSafeEqual(Buffer.from(b, "hex"), Buffer.from(sign(a), "hex"))) return null;
  return { id: null, role: "super", name: "मुख्य एडमिन", state: "", district: "", mustChange: false };
}
export async function endSession() {
  const jar = await cookies(), [a, b] = (jar.get(COOKIE)?.value ?? "").split(".");
  if (a === "s" && b) await db.query("delete from session where token_hash = $1", [hex(b)]);
  jar.delete({ name: COOKIE, path: "/admin" });
}
// Website content, messages and staff accounts: main admin only.
export async function guard() {
  if ((await staff())?.role !== "super") redirect("/admin");
}
export async function guardStaff(): Promise<Staff> {
  const s = await staff();
  if (!s) redirect("/admin");
  if (s.mustChange) redirect("/admin/password");
  return s;
}

// ---- Families and temples. Two cookies, so one person can be logged in as both. ----
const COOKIES: Record<Account, string> = { family: "member", temple: "temple" }, DAYS = 30;
export async function startAccount(kind: Account, id: string) {
  (await cookies()).set(COOKIES[kind], await newSession(`${kind}_id`, id, DAYS * 24), { httpOnly: true, sameSite: "lax", secure: await https(), path: "/", maxAge: DAYS * 86400 });
}
export async function accountId(kind: Account): Promise<string | null> {
  const token = (await cookies()).get(COOKIES[kind])?.value;
  if (!token) return null;
  const { rows } = await db.query(`select ${kind}_id as id from session where token_hash = $1 and ${kind}_id is not null and expires_at > now()`, [hex(token)]);
  return rows[0]?.id ?? null;
}
export async function endAccount(kind: Account) {
  const jar = await cookies(), token = jar.get(COOKIES[kind])?.value;
  if (token) await db.query("delete from session where token_hash = $1", [hex(token)]);
  jar.delete(COOKIES[kind]);
}
export const familyId = () => accountId("family");
