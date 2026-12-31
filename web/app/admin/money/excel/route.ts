import { reader } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { finance, ledger, totals } from "@/lib/pay";
import { readPeriod } from "@/lib/period";
import { HOWS, howText, PURPOSES, receiptName } from "@/lib/rupees";
import { work } from "@/lib/sanskar";
import { workbook } from "@/lib/xlsx";

const H = (label: string, width = 16) => ({ label, width });
export async function GET(req: Request) {
  const who = await guardStaff();
  if (!finance(who)) return new Response("Not found", { status: 404 });
  const q = readPeriod(reader(Object.fromEntries(new URL(req.url).searchParams))), [s, list, w] = await Promise.all([totals(q.from, q.to, q.test), ledger(q, 50_000), work(q.from, q.to)]);
  const back = (await db.query<{ year: string; no: number; test: boolean; name: string; at: string; amount: number; reason: string; how: keyof typeof HOWS; reference: string; actor: string }>("select p.receipt_year as year, p.receipt_no as no, p.test, p.name, to_char(coalesce(r.done_at, r.at) at time zone 'Asia/Kolkata','YYYY-MM-DD') as at, r.amount, r.reason, r.how, coalesce(nullif(r.reference,''), r.gateway_id, '') as reference, r.actor from refund r join payment p on p.id = r.payment_id where r.status <> 'failed' and p.test = $3 and (coalesce(r.done_at, r.at) at time zone 'Asia/Kolkata')::date between $1 and $2 order by r.id", [q.from, q.to, q.test])).rows;
  await db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,'Excel',$4)", [who.id, who.name, `हिसाब ${q.from} से ${q.to}${q.test ? " (अभ्यास)" : ""}`, list.length]); // no record, no file
  const file = workbook([
    { name: "सारांश", head: [H("विषय", 30), H("संख्या", 12), H("मिले", 16), H("वापस", 16), H("शुद्ध", 16)], rows: [...s.purposes.map((x) => [PURPOSES[x.purpose].hi, x.n, x.got, x.back, x.got - x.back]), ["कुल", s.count, s.got, s.back, s.got - s.back], [], ...s.hows.map((x) => [HOWS[x.how].hi, x.n, x.got])] },
    { name: "रसीदें", head: [H("रसीद क्रमांक", 18), H("तारीख", 13), H("नाम", 28), H("मोबाइल", 18), H("स्थान", 20), H("पैन", 14), H("काम", 26), H("विवरण", 44), H("राशि", 12), H("वापस", 12), H("तरीका", 18), H("लेनदेन क्रमांक", 26), H("किसने लिया", 22)], rows: list.map((p) => [receiptName(p), { day: p.paid! }, p.name, p.phone, p.place, p.pan, PURPOSES[p.purpose].hi, p.lines.map((x) => x.hi).join("; "), p.amount, p.back, howText(p.how, p.method, "hi"), p.reference || p.gateway_id || "", p.taken_by]) },
    { name: "रिफंड", head: [H("रसीद क्रमांक", 18), H("तारीख", 13), H("नाम", 28), H("राशि", 12), H("कारण", 40), H("तरीका", 16), H("लेनदेन क्रमांक", 26), H("किसने किया", 22)], rows: back.map((r) => [receiptName({ receipt_year: r.year, receipt_no: r.no, test: r.test }), { day: r.at }, r.name, r.amount, r.reason, HOWS[r.how].hi, r.reference, r.actor]) },
    { name: "आचार्य का हिस्सा", head: [H("तारीख", 13), H("क्रमांक", 14), H("संस्कार", 30), H("आचार्य", 26), H("दक्षिणा", 12), H("यात्रा व्यय", 12), H("निःशुल्क", 12), H("आचार्य को", 14), H("कल्याण कोष में", 16), H("आचार्य को दिया", 16)], rows: w.map((x) => [{ day: x.day }, x.ref, x.name_hi, x.acharya, x.dakshina, x.travel, x.free ? "हां" : "नहीं", x.toAcharya, x.toFund, x.settled ? "हां" : "नहीं"]) },
  ]);
  return new Response(new Uint8Array(file), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="samiti-hisab-${q.from}-${q.to}.xlsx"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
}
