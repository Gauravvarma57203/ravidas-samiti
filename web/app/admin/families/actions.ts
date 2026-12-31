"use server";
import { redirect } from "next/navigation";
import { applyStep, areaError, giveCode } from "@/lib/account";
import { guardStaff, type Staff } from "@/lib/auth";
import { checkFamily, indiaToday, tidy, type Input, type Result } from "@/lib/census";
import { db } from "@/lib/db";
import { familyFor, saveFamily, type Saved } from "@/lib/family";
import { may, STEPS, type Step } from "@/lib/steps";

async function store(who: Staff, raw: Input, old: Saved | null): Promise<Result | string> {
  const v = tidy(raw), errors = checkFamily(v, true, indiaToday(), true);
  if (!old && !v.consent) errors.consent = "मुखिया की सहमति जरूरी है।";
  if (Object.keys(errors).length) return { errors };
  const area = areaError(who, v);
  if (area) return { errors: area };
  try {
    const r = await saveFamily(v, { staff: who }, old, null, "hi");
    return r === "phone" ? { errors: { phone: "इस नंबर से दूसरा परिवार पंजीकृत है।" } } : r.id;
  } catch (e) { console.error("family not saved:", (e as Error).message); return { failed: "सहेजा नहीं जा सका। थोड़ी देर बाद फिर कोशिश करें।" }; }
}
export async function addFamily(raw: Input): Promise<Result> {
  const r = await store(await guardStaff(), raw, null);
  if (typeof r !== "string") return r;
  redirect(`/admin/families/${r}?note=saved`);
}
export async function editFamily(id: string, raw: Input): Promise<Result> {
  const who = await guardStaff(), old = await familyFor(who, String(id));
  if (!old) redirect("/admin/families");
  // A village in-charge can correct a form only until it has been verified.
  if (who.role === "ward" && old.status === "approved") return { failed: "यह परिवार सत्यापित हो चुका है। बदलाव के लिए जिला समिति से कहें।" };
  const r = await store(who, raw, old);
  if (typeof r !== "string") return r;
  redirect(`/admin/families/${r}?note=saved`);
}

export async function step(f: FormData) {
  const who = await guardStaff(), id = String(f.get("id") ?? ""), what = String(f.get("what") ?? "") as Step, note = String(f.get("note") ?? "").replaceAll("\0", "").trim().slice(0, 500);
  const family = await familyFor(who, id);
  if (!family) redirect("/admin/families");
  if (!Object.hasOwn(STEPS, what) || !may(who.role, what, family)) redirect(`/admin/families/${id}?note=no`);
  if (what === "return" && note.length < 5) redirect(`/admin/families/${id}?note=reason`);
  const ok = await applyStep("family", who, id, what, note, String(f.get("at") ?? ""), (c) => c.query("update family_member set seen = true where family_id = $1", [id]));
  redirect(`/admin/families/${id}?note=${ok ? "done" : "moved"}`);
}

export type Code = { code?: string; error?: string };
export async function makeCode(_: Code, f: FormData): Promise<Code> {
  const who = await guardStaff(), id = String(f.get("id") ?? ""), family = await familyFor(who, id);
  if (!family || who.role === "ward") return { error: "आपको इसकी अनुमति नहीं है।" };
  if (!family.phone) return { error: "पहले परिवार का मोबाइल नंबर जोड़ें।" };
  return { code: await giveCode("family", id, who.name) };
}
export async function removeFamily(f: FormData) {
  const who = await guardStaff(), id = String(f.get("id") ?? "");
  if (who.role !== "super" || !/^\d{1,15}$/.test(id)) redirect("/admin/families");
  await db.query("delete from family where id = $1", [id]);
  redirect("/admin/families?note=removed");
}
