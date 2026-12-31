"use server";
import { redirect } from "next/navigation";
import { guard, staff, startStaff } from "@/lib/auth";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { cleanPhone } from "@/lib/contact";
import { db } from "@/lib/db";
import { newRef, overLimit } from "@/lib/limit";
import { checkPassword, hashPassword, passwordProblem } from "@/lib/password";

export type Made = { attempt: number; error?: string; name?: string; password?: string };
const get = (f: FormData, k: string) => String(f.get(k) ?? "").replaceAll("\0", "").trim().slice(0, 150);
const fresh = () => newRef(12).replace(/(.{4})(?=.)/g, "$1-");

export async function addStaff(prev: Made, f: FormData): Promise<Made> {
  await guard();
  const attempt = prev.attempt + 1, name = get(f, "name"), phone = cleanPhone(get(f, "phone")), role = get(f, "role"), state = role === "national" ? "" : get(f, "state"), district = ["district", "ward"].includes(role) ? get(f, "district") : "";
  if (name.length < 2) return { attempt, error: "नाम लिखें।" };
  if (!phone) return { attempt, error: "सही मोबाइल नंबर लिखें।" };
  if (!["national", "state", "district", "ward"].includes(role)) return { attempt, error: "जिम्मेदारी चुनें।" };
  if (role !== "national" && !STATES.some((s) => s.value === state)) return { attempt, error: "राज्य चुनें।" };
  if (["district", "ward"].includes(role) && (state === HOME_STATE ? !DISTRICTS.some((d) => d.value === district) : district.length < 2)) return { attempt, error: "जिला चुनें।" };
  const password = fresh();
  try { await db.query("insert into staff (name, phone, role, state, district, area, password_hash) values ($1,$2,$3,$4,$5,$6,$7)", [name, phone, role, state, district, role === "ward" ? get(f, "area") : "", await hashPassword(password)]); }
  catch (e) { if ((e as { code?: string }).code === "23505") return { attempt, error: "इस नंबर का लॉगिन पहले से है।" }; throw e; }
  return { attempt, name, password };
}
export async function newStaffPassword(prev: Made, f: FormData): Promise<Made> {
  await guard();
  const id = get(f, "id"), password = fresh();
  if (!/^\d{1,15}$/.test(id)) return prev;
  const { rows: [s] } = await db.query("update staff set password_hash = $1, must_change = true where id = $2 returning name", [await hashPassword(password), id]);
  await db.query("delete from session where staff_id = $1", [id]);
  return { attempt: prev.attempt + 1, name: s?.name, password };
}
// People are switched off, not deleted, so that the history of who approved whom stays correct.
export async function toggleStaff(f: FormData) {
  await guard();
  const id = get(f, "id");
  if (/^\d{1,15}$/.test(id)) { await db.query("update staff set active = not active where id = $1", [id]); await db.query("delete from session where staff_id = $1", [id]); }
  redirect("/admin/staff");
}
export async function ownPassword(prev: Made, f: FormData): Promise<Made> {
  const who = await staff(), attempt = prev.attempt + 1, next = String(f.get("password") ?? "").slice(0, 200);
  if (!who?.id) redirect("/admin");
  if (overLimit(`staff-change ${who.id}`, 8)) return { attempt, error: "बहुत बार कोशिश हुई। 10 मिनट बाद फिर करें।" };
  const { rows: [s] } = await db.query("select password_hash, phone from staff where id = $1", [who.id]);
  if (!(await checkPassword(String(f.get("old") ?? "").trim().slice(0, 200), s?.password_hash))) return { attempt, error: "पुराना पासवर्ड सही नहीं है।" };
  const weak = passwordProblem(next, s.phone, true, 10); if (weak) return { attempt, error: weak };
  if (await checkPassword(next, s.password_hash)) return { attempt, error: "नया पासवर्ड पुराने से अलग रखें।" };
  await db.query("update staff set password_hash = $1, must_change = false where id = $2", [await hashPassword(next), who.id]);
  await db.query("delete from session where staff_id = $1", [who.id]);
  await startStaff(who.id);
  redirect("/admin/families");
}
