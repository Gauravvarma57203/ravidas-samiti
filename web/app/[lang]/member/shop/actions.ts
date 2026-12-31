"use server";
import { redirect } from "next/navigation";
import { get, isId } from "@/lib/adminform";
import { access } from "@/lib/directory";
import { overLimit } from "@/lib/limit";
import { myListing } from "@/lib/listings";
import { askPrice, cheapEnough, dropItem, itemsOf, MAX_PRICE, partnerStep, saveItem, setStock } from "@/lib/partners";
import { tradeSetting } from "@/lib/setting";
import { dropPhoto, itemText, photoFrom, rate } from "@/lib/shopform";

async function shop(f: FormData) {
  const l = f.get("lang") === "en" ? "en" : "hi", who = await access(), x = typeof who === "string" ? null : await myListing(who.id, get(f, "shop"));
  if (!x || x.kind !== "partner") redirect(`/${l}/member`);
  const back = (note: string): never => redirect(`/${l}/member/shop/${x.id}?note=${note}`);
  if (overLimit(`shop ${x.id}`, 150)) back("wait");
  return { x, back };
}
export async function keepItem(f: FormData) {
  const { x, back } = await shop(f), id = get(f, "id"), old = id ? (await itemsOf(x.id)).find((i) => i.id === id) : null, r = rate(f, MAX_PRICE), n = itemText(f), { min } = await tradeSetting();
  if (id && !old) back("gone");
  if (!r) return back("price");
  if (!cheapEnough(r.market, r.price, min)) back("dear");
  if (old?.status === "approved") back((await askPrice(x.id, old.id, r)) ? "asked" : "gone");
  if (n.name_hi.length < 2 || !n.unit) back("name");
  const photo = await photoFrom(f);
  if (photo === false) return back("photo");
  if (!(await saveItem(x.id, old?.id ?? null, { ...n, ...r, photo }))) { await dropPhoto(photo); back(old ? "gone" : "many"); }
  if (photo && old?.photo_id) await dropPhoto(old.photo_id);
  back("item");
}
export async function itemStep(f: FormData) {
  const { x, back } = await shop(f), id = get(f, "id"), what = get(f, "what");
  if (!isId(id)) back("gone");
  if (what === "drop") { await dropItem(x.id, id); back("dropped"); }
  await setStock(x.id, id, what === "on");
  back("stock");
}
export async function orderStep(f: FormData) {
  const { x, back } = await shop(f), what = get(f, "what"), note = get(f, "note", 300);
  if (what === "refuse" && note.length < 5) back("reason");
  back((await partnerStep(x.id, get(f, "id"), what, note)) ? "order" : "late");
}
