"use server";
import { redirect } from "next/navigation";
import { guardStaff } from "@/lib/auth";
import { decide, staffListing } from "@/lib/listings";

export async function decideListing(f: FormData) {
  const who = await guardStaff(), id = String(f.get("id") ?? ""), yes = f.get("what") === "approve", note = String(f.get("note") ?? "").replaceAll("\0", "").trim().slice(0, 500);
  if (!(await staffListing(who, id))) redirect("/admin/requests");
  if (!yes && note.length < 5) redirect(`/admin/requests/${id}?note=reason`);
  const ok = await decide(who, id, yes, yes ? "" : note, String(f.get("at") ?? ""));
  redirect(`/admin/requests/${id}?note=${ok ? "done" : "moved"}`);
}
