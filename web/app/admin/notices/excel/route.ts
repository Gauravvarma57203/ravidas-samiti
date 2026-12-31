import { areaName } from "@/lib/areas";
import { db } from "@/lib/db";
import { areaFor, readers } from "@/lib/notices";
import { guardReports } from "@/lib/report";
import { workbook } from "@/lib/xlsx";

// The number list an SMS, WhatsApp or email service asks for. Verified families of the staff member's own area only.
export async function GET(req: Request) {
  const who = await guardReports(), q = new URL(req.url).searchParams, s = (k: string) => (q.get(k) ?? "").replaceAll("\0", "").trim().slice(0, 100), a = areaFor(who, s("state"), s("district")), list = await readers(who, a);
  await db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,'Excel',$4)", [who.id, who.name, `सूचना भेजने की सूची: ${[a.district, a.state].filter(Boolean).map((x) => areaName(x, "hi")).join(", ") || "पूरा भारत"}`, list.length]); // no record, no file
  const file = workbook([{ name: "नंबर और ईमेल", head: [["नाम", 28], ["मोबाइल", 18], ["ईमेल", 28], ["शहर", 20], ["जिला", 18], ["राज्य", 18], ["परिवार क्रमांक", 16]].map(([label, width]) => ({ label: String(label), width: Number(width) })), rows: list.map((r) => [r.name, r.phone, r.email, r.city, areaName(r.district, "hi"), areaName(r.state, "hi"), r.ref]) }]);
  return new Response(new Uint8Array(file), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": 'attachment; filename="samiti-numbers.xlsx"', "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
}
