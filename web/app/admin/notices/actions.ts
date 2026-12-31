"use server";
import { redirect } from "next/navigation";
import { guardReports } from "@/lib/report";
import { indiaToday, realDay } from "@/lib/census";
import { STATES } from "@/lib/areas";
import { db } from "@/lib/db";
import { areaFor, NKINDS, removeNotice } from "@/lib/notices";

const get = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").replaceAll("\0", "").trim().slice(0, max);
export async function addNotice(f: FormData) {
  const who = await guardReports(), kind = get(f, "kind", 20), title = get(f, "title", 150), body = get(f, "body", 2000), until = get(f, "until", 10), a = areaFor(who, get(f, "state", 100), get(f, "district", 100));
  const ok = Object.hasOwn(NKINDS, kind) && title.length > 1 && body.length > 4 && realDay(until) && until >= indiaToday() && (!a.state || STATES.some((s) => s.value === a.state));
  if (!ok) redirect("/admin/notices?note=missing");
  await db.query("insert into notice (staff_id, actor, kind, title, body, state, district, until) values ($1,$2,$3,$4,$5,$6,$7,$8)", [who.id, who.name, kind, title, body, a.state, a.district, until]);
  redirect("/admin/notices?note=saved");
}
export async function dropNotice(f: FormData) {
  const who = await guardReports(), id = get(f, "id", 15);
  if (/^\d{1,15}$/.test(id)) await removeNotice(who, id);
  redirect("/admin/notices?note=removed");
}
