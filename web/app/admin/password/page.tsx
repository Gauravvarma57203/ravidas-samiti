import { redirect } from "next/navigation";
import Bar from "../Bar";
import { OwnPassword } from "../staff/Forms";
import { staff } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function Password() {
  const who = await staff();
  if (!who?.id) redirect("/admin");
  return <><Bar who={who} now="password" /><main className="abody"><h1>{who.mustChange ? "अपना नया पासवर्ड बनाएं" : "पासवर्ड बदलें"}</h1><OwnPassword /></main></>;
}
