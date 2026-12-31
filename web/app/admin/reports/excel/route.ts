import { redirect } from "next/navigation";
import { indiaToday } from "@/lib/census";
import { byPerson, families, guardReports, MAX_ROWS, people, readFilter, record, sheets, summary, toQuery } from "@/lib/report";
import { workbook } from "@/lib/xlsx";

export async function GET(req: Request) {
  const who = await guardReports(), q = new URL(req.url).searchParams, f = readFilter((k) => q.get(k) ?? ""), s = await summary(who, f);
  if (s.members > MAX_ROWS) redirect(`/admin/reports?${toQuery(f)}&note=big`);
  const [fams, list] = await Promise.all([byPerson(f.kind) ? [] : families(who, f, MAX_ROWS), f.kind === "outstation" ? [] : people(who, f, MAX_ROWS)]);
  const file = workbook(sheets(f, s, fams, list));
  await record(who, f, "Excel", list.length || fams.length); // no record, no file
  return new Response(new Uint8Array(file), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="samiti-${f.kind}-${indiaToday()}.xlsx"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
}
