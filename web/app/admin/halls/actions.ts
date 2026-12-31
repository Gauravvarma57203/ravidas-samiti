"use server";
import { redirect } from "next/navigation";
import { get, isId, whole } from "@/lib/adminform";
import { areaError } from "@/lib/account";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { indiaToday, realDay } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { db } from "@/lib/db";
import { closeDays, decideAdmission, decideHall, saveHall, staffHall } from "@/lib/halls";
import { toWebp } from "@/lib/images";

export async function keepHall(f: FormData) {
  const who = await guardStaff(), id = get(f, "id"), old = isId(id) ? await staffHall(who, id) : null;
  if (who.role === "ward" || (id && !old)) redirect("/admin/halls");
  const back = (n: string): never => redirect(`/admin/halls${old ? `/${old.id}` : ""}?note=${n}`);
  const kind = get(f, "kind"), name = get(f, "name_hi", 120), address = get(f, "address"), city = get(f, "city", 100), state = get(f, "state"), district = get(f, "district", 100), typed = get(f, "phone", 25), phone = typed ? cleanPhone(typed) : "", rent = whole(f, "rent", 0, 10_000_000), places = get(f, "places") ? whole(f, "places", 1, 100_000) : null;
  if (!["hall", "hostel"].includes(kind) || name.length < 2 || address.length < 2 || city.length < 2 || rent === null || (get(f, "places") && places === null) || !STATES.some((s) => s.value === state) || (state === HOME_STATE ? !DISTRICTS.some((d) => d.value === district) : district.length < 2)) back("missing");
  if (phone === null) return back("phone");
  if (areaError(who, { state, district })) back("area");
  let photo = old?.photo_id ?? null;
  const file = f.get("photo");
  if (file instanceof File && file.size) {
    const out = await toWebp(file);
    if (!out) return back("photo");
    photo = (await db.query("insert into photo (bytes, width, height, caption_hi, caption_en, link, gallery) values ($1,$2,$3,'','','',false) returning id", [out.data, out.info.width, out.info.height])).rows[0].id;
  }
  const saved = await saveHall(who, old?.id ?? null, { kind: (old?.kind ?? kind) as "hall", name_hi: name, name_en: get(f, "name_en", 120), address, city, state, district, phone, about_hi: get(f, "about_hi", 3000), about_en: get(f, "about_en", 3000), rules_hi: get(f, "rules_hi", 5000), rules_en: get(f, "rules_en", 5000), places, rent: rent!, open: f.get("open") === "on", photo_id: photo });
  if (old?.photo_id && old.photo_id !== photo) await db.query("delete from photo where id = $1 and not gallery", [old.photo_id]); // a replaced photo must not stay reachable
  redirect(`/admin/halls/${saved}?note=saved`);
}
async function mine(f: FormData) {
  const who = await guardStaff(), h = await staffHall(who, get(f, "hall"));
  if (!h) redirect("/admin/halls");
  return { who, h, back: (n: string): never => redirect(`/admin/halls/${h.id}?note=${n}`) };
}
export async function judgeBooking(f: FormData) {
  const { who, h, back } = await mine(f), id = get(f, "id"), what = get(f, "what"), note = get(f, "note"), rent = whole(f, "rent", 0, 100_000_000);
  if (!isId(id) || !["confirmed", "refused", "cancelled"].includes(what)) return back("missing");
  if (what === "confirmed" && rent === null) back("rent");
  if (what !== "confirmed" && note.length < 5) back("reason");
  back(await decideHall(who, h.id, id, what as "confirmed", rent ?? 0, note));
}
export async function shutDays(f: FormData) {
  const { who, h, back } = await mine(f), from = get(f, "from", 10), to = get(f, "to", 10) || from, why = get(f, "why", 120);
  if (!realDay(from) || !realDay(to) || to < from || from < indiaToday() || Date.parse(to) - Date.parse(from) > 366 * 864e5 || why.length < 2) back("days");
  back(await closeDays(who, h.id, from, to, why));
}
export async function judgeAdmission(f: FormData) {
  const { who, h, back } = await mine(f), id = get(f, "id"), yes = get(f, "what") === "yes", note = get(f, "note");
  if (!isId(id)) back("missing");
  if (!yes && note.length < 5) back("reason");
  back((await decideAdmission(who, h.id, id, yes, note)) ? "ok" : "moved");
}
