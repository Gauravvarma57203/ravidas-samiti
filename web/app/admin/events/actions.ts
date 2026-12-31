"use server";
import { redirect } from "next/navigation";
import { guardStaff } from "@/lib/auth";
import { checkIn, judge, seesEvents } from "@/lib/events";

const get = (f: FormData, k: string) => String(f.get(k) ?? "").replaceAll("\0", "").trim().slice(0, 300);
export async function judgeEntry(f: FormData) {
  const who = await guardStaff(), id = get(f, "id"), post = get(f, "post"), yes = get(f, "what") === "ok", note = get(f, "note");
  if (!seesEvents(who) || !/^\d{1,15}$/.test(id) || !/^\d{1,15}$/.test(post)) redirect("/admin/families");
  if (!yes && note.length < 5) redirect(`/admin/events/${post}?note=reason`);
  redirect(`/admin/events/${post}?note=${(await judge(id, yes, yes ? "" : note)) ? "done" : "moved"}`);
}
export async function letIn(f: FormData) {
  const who = await guardStaff(), id = get(f, "id"), ref = get(f, "ref");
  if (!/^\d{1,15}$/.test(id)) redirect("/admin/events/check");
  redirect(`/admin/events/check?code=${encodeURIComponent(ref)}&note=${(await checkIn(id, who)) ? "in" : "not"}`);
}
