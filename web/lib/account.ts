import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import type { Staff } from "./auth";
import { db } from "./db";
import { scope } from "./family";
import { newRef } from "./limit";
import { STEPS, type Step } from "./steps";

// Families and temples have the same login, approval steps and history. `kind` is only ever one of these two names.
export type Account = "family" | "temple";
export const accountOf = (v: unknown): Account => (v === "temple" ? "temple" : "family");
export const note = (c: Pick<PoolClient, "query">, kind: Account, id: string, actor: string, action: string, text = "") =>
  c.query(`insert into ${kind}_log (${kind}_id, actor, action, note) values ($1,$2,$3,$4)`, [id, actor, action, text]);
export const history = async (kind: Account, id: string) =>
  (await db.query<{ id: string; at: string; actor: string; action: string; note: string }>(`select id, to_char(at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, actor, action, note from ${kind}_log where ${kind}_id = $1 order by id desc limit 100`, [id])).rows;
// When the record last changed. A step is refused if this moved after the staff member opened the page.
export async function version(kind: Account, id: string): Promise<string | null> {
  if (!/^\d{1,15}$/.test(id)) return null;
  return (await db.query(`select extract(epoch from updated_at)::text as at from ${kind} where id = $1`, [id])).rows[0]?.at ?? null;
}

// The caller has already checked `may`. The area and the version are checked again inside the update itself.
export async function applyStep(kind: Account, who: Staff, id: string, what: Step, reason: string, at: string, then: (c: PoolClient) => Promise<unknown>) {
  const c = await db.connect();
  try {
    await c.query("begin");
    const args = what === "return" ? [id, reason, at] : [id, at], w = scope(who, args.length + 1);
    const r = await c.query(`update ${kind} f set ${STEPS[what].set} where f.id = $1 and ${STEPS[what].from} and extract(epoch from f.updated_at)::text = $${args.length} and ${w.sql}`, [...args, ...w.args]);
    if (r.rowCount) {
      if (what === "approve" || what === "seen") await then(c);
      await note(c, kind, id, who.name, STEPS[what].log, reason);
    }
    await c.query("commit");
    return !!r.rowCount;
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
// One-time code for setting a password. Only its hash is stored.
export async function giveCode(kind: Account, id: string, actor: string) {
  const code = newRef(8);
  await db.query(`update ${kind} set reset_hash = $1, reset_until = now() + interval '24 hours' where id = $2`, [createHash("sha256").update(code).digest("hex"), id]);
  await note(db, kind, id, actor, "पासवर्ड कोड बनाया");
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
// Staff limited to one area cannot enter a record into, or move it to, another area.
export function areaError(who: Staff, v: { state: string; district: string }): Record<string, string> | null {
  if (["state", "district", "ward"].includes(who.role) && v.state !== who.state) return { state: "यह राज्य आपके क्षेत्र में नहीं है।" };
  if (["district", "ward"].includes(who.role) && v.district.toLowerCase() !== who.district.toLowerCase()) return { district: "यह जिला आपके क्षेत्र में नहीं है।" };
  return null;
}
