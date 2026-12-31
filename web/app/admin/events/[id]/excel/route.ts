import { guardStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { entries, eventById, seesEvents } from "@/lib/events";
import { REGS, shown } from "@/lib/forms";
import { workbook, type Cell } from "@/lib/xlsx";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await guardStaff(), e = seesEvents(who) ? await eventById((await params).id) : null;
  if (!e) return new Response("Not found", { status: 404 });
  const list = await entries(e.id), fields = REGS[e.reg].parts.flatMap((p) => p.fields.filter((f) => f.type !== "tick").map((f) => ({ f, label: e.reg === "wedding" ? `${p.title.hi}: ${f.label.hi}` : f.label.hi })));
  const S = { ok: "पास चालू", waiting: "जांच बाकी", refused: "अस्वीकार", cancelled: "रद्द" };
  const rows = list.map((x): Cell[] => [x.ref, S[x.status], { day: x.at }, x.came ?? "", ...fields.map(({ f }): Cell => (f.type === "date" && x.data[f.key] ? { day: x.data[f.key] } : f.type === "number" ? Number(x.data[f.key]) : shown(f, x.data[f.key] ?? "", "hi")))]);
  await db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,'Excel',$4)", [who.id, who.name, `कार्यक्रम का पंजीयन: ${e.title_hi}`, rows.length]); // no record, no file
  const file = workbook([{ name: "पंजीयन", head: [{ label: "क्रमांक", width: 14 }, { label: "स्थिति", width: 14 }, { label: "तारीख", width: 13 }, { label: "प्रवेश", width: 18 }, ...fields.map((x) => ({ label: x.label, width: 24 }))], rows }]);
  return new Response(new Uint8Array(file), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="samiti-event-${e.id}.xlsx"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
}
