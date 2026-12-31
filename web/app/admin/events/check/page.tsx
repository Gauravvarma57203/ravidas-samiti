import { letIn } from "../actions";
import Bar from "../../Bar";
import { guardStaff } from "@/lib/auth";
import { indiaToday } from "@/lib/census";
import { entryByCode, seesEvents } from "@/lib/events";
import { daySpan, showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
// Opens when a pass is scanned with a phone camera. Any samiti login can use it at the entrance.
export default async function Check({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), q = await searchParams, code = String(q.code ?? "").slice(0, 60), note = String(q.note ?? ""), e = code ? await entryByCode(code) : null;
  const today = indiaToday(), why = !e ? "" : e.status === "waiting" ? "यह आवेदन अभी स्वीकृत नहीं हुआ है।" : e.status !== "ok" ? "यह पास रद्द है। प्रवेश न दें।" : e.came ? `इस पास से ${e.came} पर प्रवेश हो चुका है (${e.came_by})।` : e.day !== today ? `यह पास ${showDay(e.day, "hi")} के कार्यक्रम का है, आज का नहीं।` : "";
  return (
    <>
      <Bar who={who} now={seesEvents(who) ? "events" : "check"} />
      <main className="abody">
        <h1>प्रवेश पास की जांच</h1>
        <form className="find" role="search"><label><span>पास का क्रमांक लिखें, या फोन के कैमरे से QR कोड स्कैन करें</span><input name="code" defaultValue={e?.ref ?? ""} maxLength={60} autoComplete="off" /></label><button className="btn dark">जांचें</button></form>
        {code && !e && <p className="note bad" role="alert">यह पास समिति के रिकॉर्ड में नहीं है। प्रवेश न दें।</p>}
        {e && (note === "in" && e.came ? <p className="note" role="status">प्रवेश दर्ज हो गया: {e.people} {e.reg === "wedding" ? "जोड़ा" : "लोग"}।</p> : why ? <p className="note bad" role="alert">{why}</p> : <p className="note" role="status">पास सही है।</p>)}
        {e && <section className="part"><h2>{e.name}</h2><div><p>{e.title_hi}, {daySpan(e.day, e.to, "hi")}</p><p>क्रमांक <strong>{e.ref}</strong>, {e.reg === "wedding" ? "वर और वधू" : `${e.people} लोग`}</p>{!why && note !== "in" && <form action={letIn}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="ref" value={e.ref} /><button className="btn">प्रवेश दें</button></form>}</div></section>}
      </main>
    </>
  );
}
