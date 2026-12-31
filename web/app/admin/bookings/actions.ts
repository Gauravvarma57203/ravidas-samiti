"use server";
import { redirect } from "next/navigation";
import { get, isId, whole } from "@/lib/adminform";
import { areaError } from "@/lib/account";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { indiaToday, realDay, type Result } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { CERTS, checkCert, tidyForm, type Answers } from "@/lib/forms";
import { arrange, certOf, decideFree, drop, finish, giveCert, saveAcharya, staffBooking, withdrawCert } from "@/lib/sanskar";

export async function changeBooking(f: FormData) {
  const who = await guardStaff(), id = get(f, "id"), at = get(f, "at", 40), what = get(f, "what"), note = get(f, "note");
  if (!isId(id) || who.role === "ward") redirect("/admin/families");
  const back = (n: string): never => redirect(`/admin/bookings/${id}?note=${n}`);
  if (what === "arrange") {
    const day = get(f, "day", 10), time = get(f, "time", 60), acharya = get(f, "acharya"), km = whole(f, "km", 0, 5000), travel = whole(f, "travel", 0, 100_000);
    if (!isId(acharya) || !realDay(day) || time.length < 2 || km === null || travel === null) return back("missing");
    if (day < indiaToday()) back("past");
    if (travel > 0 && km <= 10) back("near");
    back((await arrange(who, id, at, { acharya, day, time, km, travel })) ? "done" : "moved");
  }
  if (what === "free" || what === "notfree") {
    if (what === "notfree" && note.length < 5) back("reason");
    back((await decideFree(who, id, at, what === "free", note)) ? "done" : "moved");
  }
  if (what === "finish") back((await finish(who, id, at)) ? "done" : "moved");
  if (what === "cancel") { if (note.length < 5) back("reason"); back((await drop(who, id, at, note)) ? "done" : "moved"); }
  back("missing");
}
export async function makeCert(id: string, raw: Answers): Promise<Result> {
  const who = await guardStaff(), b = await staffBooking(who, String(id));
  if (!b || !b.cert || b.status !== "done") return { failed: "प्रमाण पत्र संस्कार संपन्न होने के बाद ही बन सकता है।" };
  const v = tidyForm(CERTS[b.cert].parts, raw), errors = checkCert(b.cert, v, b.day);
  if (Object.keys(errors).length) return { errors };
  await giveCert(who, b, v);
  redirect(`/admin/bookings/${b.id}?note=cert`);
}
export async function takeBackCert(f: FormData) {
  const b = await staffBooking(await guardStaff(), get(f, "id"));
  if (!b) redirect("/admin/bookings");
  if (await certOf(b.id)) await withdrawCert(await guardStaff(), b.id);
  redirect(`/admin/bookings/${b.id}?note=uncert`);
}
export async function keepAcharya(f: FormData) {
  const who = await guardStaff(), id = get(f, "id"), name = get(f, "name", 100), phone = cleanPhone(get(f, "phone", 25)), city = get(f, "city", 100), state = get(f, "state"), district = get(f, "district", 100);
  if (who.role === "ward") redirect("/admin/families");
  const back = (n: string): never => redirect(`/admin/bookings/acharyas?note=${n}`);
  if (name.length < 2 || city.length < 2 || !STATES.some((s) => s.value === state) || (state === HOME_STATE ? !DISTRICTS.some((d) => d.value === district) : district.length < 2)) back("missing");
  if (!phone) return back("phone");
  if (areaError(who, { state, district })) back("area");
  back({ ok: "saved", phone: "twice", no: "area" }[await saveAcharya(who, isId(id) ? id : null, { name, phone, city, state, district, note: get(f, "note", 300), active: f.get("active") === "on" })]);
}
