import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PrintButton from "../PrintButton";
import Totals from "../Totals";
import { areaName } from "@/lib/areas";
import { indiaToday, STATUS } from "@/lib/census";
import { NAME } from "@/lib/content";
import { areaOf, byPerson, describe, families, guardReports, linesOf, MAX_PRINT, people, readFilter, record, summary, toQuery } from "@/lib/report";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const place = (r: { address: string; city: string; district: string; state: string; pincode: string }) => [...new Set([r.address, r.city, areaName(r.district, "hi"), areaName(r.state, "hi"), r.pincode])].filter(Boolean).join(", ");
const read = async (p: Props["searchParams"]) => { const q = await p; return readFilter((k) => (typeof q[k] === "string" ? (q[k] as string) : "")); };
// The browser offers this title as the PDF's file name.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { return { title: `samiti-${(await read(searchParams)).kind}-${indiaToday()}` }; }

export default async function Print({ searchParams }: Props) {
  const who = await guardReports(), f = await read(searchParams), s = await summary(who, f), donors = f.kind === "donors";
  if (linesOf(f, s) > MAX_PRINT) redirect(`/admin/reports?${toQuery(f)}`);
  const list = byPerson(f.kind) ? await people(who, f, MAX_PRINT) : [], fams = byPerson(f.kind) ? [] : await families(who, f, MAX_PRINT);
  await record(who, f, "PDF", list.length || fams.length);
  const head = donors ? ["क्र.", "ब्लड ग्रुप", "नाम", "उम्र", "मोबाइल", "शहर और जिला", "परिवार क्रमांक"] : f.kind === "seniors" ? ["क्र.", "नाम", "उम्र", "मुखिया", "मोबाइल", "पता", "परिवार क्रमांक"] : f.kind === "outstation" ? ["क्र.", "परिवार क्रमांक", "मुखिया", "बाहर रहने वाले सदस्य", "मोबाइल", "परिवार का शहर", "स्थिति"] : ["क्र.", "परिवार क्रमांक", "मुखिया", "पिता या पति", "सदस्य", "मोबाइल", "पता", "स्थिति"];
  return (
    <main className="report">
      <style>{"@page{size:A4 landscape;margin:12mm}"}</style>
      <p className="noprint"><a href={`/admin/reports?${toQuery(f)}`}>वापस</a></p>
      <header><p>{NAME.hi}</p><h1>{describe(f)}</h1><p>क्षेत्र: {areaOf(who)}. तारीख: {showDay(indiaToday(), "hi")}. बनाने वाले: {who.name}</p></header>
      <PrintButton />
      <Totals s={s} kind={f.kind} />
      <table className="rows"><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
        {donors ? list.map((m, i) => <tr key={i}><td>{i + 1}</td><td><strong>{m.blood}</strong></td><td>{m.name}</td><td>{m.age}</td><td>{m.phone}{m.private && " (निजी)"}</td><td>{[...new Set([m.city, areaName(m.district, "hi")])].join(", ")}</td><td>{m.ref}</td></tr>)
          : f.kind === "seniors" ? list.map((m, i) => <tr key={i}><td>{i + 1}</td><td>{m.name}</td><td>{m.age}</td><td>{m.head}</td><td>{m.phone}</td><td>{place(m)}</td><td>{m.ref}</td></tr>)
          : f.kind === "outstation" ? fams.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td>{r.ref}</td><td>{r.head}</td><td>{r.outstation || "पूरा परिवार विदेश में"}</td><td>{r.phone}</td><td>{place({ ...r, address: "", pincode: "" })}</td><td>{STATUS[r.status].hi}</td></tr>)
          : fams.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td>{r.ref}</td><td>{r.head}</td><td>{r.father}</td><td>{r.size}</td><td>{r.phone}</td><td>{place(r)}</td><td>{STATUS[r.status].hi}</td></tr>)}
      </tbody></table>
      <p className="hint">गोपनीय: इसमें परिवारों की निजी जानकारी है। केवल समिति के काम के लिए।{donors && " “निजी” लिखे नंबर सदस्यों को न दें, समिति स्वयं फोन करे।"}</p>
    </main>
  );
}
