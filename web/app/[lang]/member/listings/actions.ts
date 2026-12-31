"use server";
import { redirect } from "next/navigation";
import { indiaToday, type Result } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { db } from "@/lib/db";
import { access } from "@/lib/directory";
import { checkListing, isKind, LISTINGS, PERSONAL, tidyForm, type Answers, type Kind } from "@/lib/forms";
import { isPdf, toWebp } from "@/lib/images";
import { overLimit } from "@/lib/limit";
import { addListing, adults, candidates, dropFile, editListing, isId, job, missing, myListing, saveFile, sendListing } from "@/lib/listings";
import { answer, sendInterest } from "@/lib/match";
import { heldBack } from "@/lib/partners";
import { bill } from "@/lib/pay";

const L = (v: unknown) => (v === "en" ? "en" : "hi");
const get = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").replaceAll("\0", "").trim().slice(0, max);
const words = (l: string) => (hi: string, en: string) => (l === "en" ? en : hi);
// Every action needs a family that is verified at this moment.
async function family(l: string) {
  const who = await access();
  if (typeof who === "string") redirect(`/${l}/member`);
  return who.id;
}
async function own(f: FormData) {
  const l = L(f.get("lang")), id = await family(l), x = await myListing(id, get(f, "id"));
  if (!x) redirect(`/${l}/member`);
  return { l, id, x, back: (note: string): never => redirect(`/${l}/member/listings/${x.kind}/${x.id}?note=${note}`) };
}

export async function saveListing(lang: string, kind: Kind, target: { id?: string; member?: string }, raw: Answers): Promise<Result> {
  const l = L(lang), t = words(l), who = await family(l);
  if (!isKind(kind)) return { failed: t("फॉर्म नहीं भेजा जा सका।", "The form could not be sent.") };
  const v = tidyForm(LISTINGS[kind].parts, raw), errors = checkListing(kind, v, l === "hi", indiaToday());
  if (Object.keys(errors).length) return { errors };
  if (overLimit(`listing ${who}`, 30)) return { failed: t("बहुत बार बदला गया। 10 मिनट बाद फिर कोशिश करें।", "Too many changes. Try again in 10 minutes.") };
  let id = "";
  if (target?.id) {
    const old = await myListing(who, String(target.id));
    if (!old || old.kind !== kind) return { failed: t("यह फॉर्म अब नहीं है।", "This form no longer exists.") };
    await editListing(old, v); id = old.id;
  } else {
    const member = PERSONAL.includes(kind) ? String(target?.member ?? "") : null;
    if (member !== null && !(await candidates(who, kind)).some((m) => m.id === member)) return { failed: t("इस सदस्य के लिए यह फॉर्म नहीं भरा जा सकता।", "This form cannot be filled in for this member.") };
    const r = await addListing(who, kind, member, v);
    if (r === "full") return { failed: t("आप इससे ज्यादा नहीं जोड़ सकते। पहले कोई पुराना हटाएं।", "You cannot add any more. Remove an old one first.") };
    if (r === "twice") return { failed: t("इस सदस्य की प्रोफाइल पहले से है।", "This member already has a profile.") };
    if (r === "barred") return { failed: t("समिति ने आपके परिवार की पार्टनर साझेदारी रद्द की है। समिति को फोन करें।", "The samiti has cancelled your family's partnership. Please call the samiti.") };
    id = r;
  }
  redirect(`/${l}/member/listings/${kind}/${id}?note=saved`);
}
export async function upload(f: FormData) {
  const { x, id, back } = await own(f), slot = LISTINGS[x.kind].files.find((s) => s.slot === get(f, "slot")), file = f.get("file");
  if (!slot || !(file instanceof File) || !file.size) return back("choose");
  if (overLimit(`upload ${id}`, 40)) return back("wait");
  if (slot.pdf && file.size <= 10 * 1048576) { const b = Buffer.from(await file.arrayBuffer()); if (isPdf(b)) { await saveFile(x, slot.slot, "application/pdf", b); return back("file"); } }
  const img = await toWebp(file, 1600);
  if (!img) return back(slot.pdf ? "badfile" : "badphoto");
  await saveFile(x, slot.slot, "image/webp", img.data);
  back("file");
}
export async function removeFile(f: FormData) {
  const { x, back } = await own(f), slot = get(f, "slot");
  if (LISTINGS[x.kind].files.some((s) => s.slot === slot)) await dropFile(x, slot);
  back("gone");
}
export async function sendForCheck(f: FormData) {
  const { x, back } = await own(f);
  if (missing(x).length) back("need");
  await sendListing(x);
  back("sent");
}
export async function toggleClosed(f: FormData) {
  const { x, back } = await own(f);
  await db.query("update listing set closed = $2 where id = $1", [x.id, !x.closed]);
  back(x.closed ? "open" : "closed");
}
export async function removeListing(f: FormData) {
  const { l, x, back } = await own(f);
  if (x.kind === "partner" && ((await heldBack(x.id)) || (await bill("share", x.id))?.due)) back("held");
  await db.query("delete from listing where id = $1", [x.id]);
  redirect(`/${l}/member/listings/${x.kind}?note=removed`);
}

export async function interest(f: FormData) {
  const l = L(f.get("lang")), id = await family(l), to = get(f, "to");
  const r = overLimit(`interest ${id}`, 30) ? "full" : await sendInterest(id, get(f, "mine"), to);
  redirect(r === "no" ? `/${l}/member/matches` : `/${l}/member/matches/${isId(to) ? to : ""}?note=${r}`);
}
export async function reply(f: FormData) {
  const l = L(f.get("lang")), id = await family(l), ok = await answer(id, get(f, "id"), get(f, "what") === "accept");
  redirect(`/${l}/member/interests?note=${ok ? (get(f, "what") === "accept" ? "agreed" : "ended") : "late"}`);
}

export async function applyJob(f: FormData) {
  const l = L(f.get("lang")), who = await family(l), id = get(f, "job"), j = await job(id), member = get(f, "member"), phone = cleanPhone(get(f, "phone", 25)), message = get(f, "message", 1500);
  if (!j) redirect(`/${l}/services/jobs`);
  const back = (note: string): never => redirect(`/${l}/services/jobs/${j.id}?note=${note}`);
  if (j.family_id === who || !(await adults(who)).some((m) => m.id === member)) back("no");
  if (!phone) back("phone");
  if (overLimit(`apply ${who}`, 20)) back("wait");
  await db.query("insert into job_apply (listing_id, member_id, phone, message) values ($1,$2,$3,$4) on conflict (listing_id, member_id) do update set phone = $3, message = $4", [j.id, member, phone, message]);
  back("applied");
}
