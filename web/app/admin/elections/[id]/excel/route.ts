import { staff } from "@/lib/auth";
import { GENDERS, nameOf } from "@/lib/census";
import { db } from "@/lib/db";
import { electionById, roll } from "@/lib/elections";
import { age } from "@/lib/family";
import { finance } from "@/lib/pay";
import { sheetFile, workbook } from "@/lib/xlsx";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await staff(), e = who && !who.mustChange && finance(who) ? await electionById((await params).id, true) : null;
  if (!who || !e) return new Response("Not found", { status: 404 });
  const list = await roll(e);
  await db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,'Excel',$4)", [who.id, who.name, `मतदाता सूची: ${e.title_hi}`, list.length]); // no record, no file
  return sheetFile(workbook([{ name: "मतदाता सूची", head: [["क्रम", 8], ["नाम", 28], ["पिता (परिवार के मुखिया के)", 26], ["उम्र", 8], ["लिंग", 10], ["शहर या गांव", 22], ["परिवार क्रमांक", 16], ["हस्ताक्षर", 24]].map(([label, width]) => ({ label: String(label), width: Number(width) })), rows: list.map((v, i) => [i + 1, v.name, v.father, age(v.dob), nameOf(GENDERS, v.gender, "hi"), v.city, v.ref, ""]) }]), `samiti-voters-${e.id}`);
}
