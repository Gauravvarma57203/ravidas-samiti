import { staff } from "@/lib/auth";
import { db } from "@/lib/db";
import { electionById, elog } from "@/lib/elections";
import { finance } from "@/lib/pay";
import { makeCodes, practice } from "@/lib/voting";
import { sheetFile, workbook } from "@/lib/xlsx";

// Practice vote only. The codes exist in this one file and nowhere else.
export async function POST(r: Request, { params }: { params: Promise<{ id: string }> }) {
  if (["cross-site", "same-site"].includes(r.headers.get("sec-fetch-site") ?? "")) return new Response("Not found", { status: 404 }); // only from our own page
  const who = await staff(), e = practice() && who && !who.mustChange && finance(who) ? await electionById((await params).id, true) : null;
  if (!who || !e || !e.online || e.result) return new Response("Not found", { status: 404 });
  const list = await makeCodes(e);
  if (!list.length) return new Response(null, { status: 303, headers: { location: `/admin/elections/${e.id}?note=none` } });
  await db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,'Excel',$4)", [who.id, who.name, `अभ्यास मतदान के कोड: ${e.title_hi}`, list.length]);
  await elog(e.id, who.name, "अभ्यास मतदान के कोड बनाए", String(list.length));
  return sheetFile(workbook([{ name: "अभ्यास कोड", head: [["नाम", 28], ["परिवार क्रमांक", 16], ["शहर", 20], ["कोड (केवल अभ्यास)", 26]].map(([label, width]) => ({ label: String(label), width: Number(width) })), rows: list.map(({ v, code }) => [v.name, v.ref, v.city, code.match(/.{4}/g)!.join("-")]) }]), `samiti-practice-codes-${e.id}`);
}
