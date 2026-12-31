"use server";
import { redirect } from "next/navigation";
import { get } from "@/lib/adminform";
import { access } from "@/lib/directory";
import { db } from "@/lib/db";
import { myNomination, withdraw } from "@/lib/elections";
import { overLimit } from "@/lib/limit";
import { closeOpen } from "@/lib/pay";
import { dropPhoto, photoFrom } from "@/lib/shopform";

export async function nominationStep(f: FormData) {
  const l = f.get("lang") === "en" ? "en" : "hi", who = await access(), c = typeof who === "string" ? null : await myNomination(who.id, get(f, "id"));
  if (!c || typeof who === "string") redirect(`/${l}/member`);
  const at = (note: string): never => redirect(`/${l}/member/nominations/${c.id}?note=${note}`);
  if (get(f, "what") === "withdraw") { const ok = await withdraw(who.id, c.id); if (ok) await closeOpen("election", c.id); at(ok ? "withdrawn" : "late"); }
  // After acceptance the photo on the public list cannot be swapped.
  if (c.status !== "new") at("late");
  if (overLimit(`nomination ${who.id}`, 20)) at("late");
  const photo = await photoFrom(f);
  if (!photo) return at("photo");
  const r = await db.query("update candidate set photo_id = $2 where id = $1 and status = 'new'", [c.id, photo]);
  await dropPhoto(r.rowCount ? c.photo_id : photo);
  at(r.rowCount ? "saved" : "late");
}
