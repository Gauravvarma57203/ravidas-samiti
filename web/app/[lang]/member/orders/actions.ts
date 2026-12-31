"use server";
import { redirect } from "next/navigation";
import { get } from "@/lib/adminform";
import { access } from "@/lib/directory";
import { overLimit } from "@/lib/limit";
import { customerStep } from "@/lib/partners";

export async function myOrder(f: FormData) {
  const l = f.get("lang") === "en" ? "en" : "hi", who = await access(), what = get(f, "what"), text = get(f, "text", 800), stars = Number(get(f, "stars"));
  if (typeof who === "string") redirect(`/${l}/member`);
  const at = (note: string): never => redirect(`/${l}/member/orders?note=${note}`);
  if (what === "rate" && !(Number.isInteger(stars) && stars >= 1 && stars <= 5)) at("stars");
  if (what === "complain" && text.length < 10) at("words");
  if (overLimit(`orders ${who.id}`, 40)) at("wait");
  at((await customerStep(who.id, get(f, "id"), what, { stars, text })) ? { cancel: "cancelled", done: "done", rate: "rated", complain: "complained" }[what] ?? "late" : "late");
}
