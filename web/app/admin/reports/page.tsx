import Bar from "../Bar";
import Totals from "./Totals";
import { areaName } from "@/lib/areas";
import { BLOOD, STATUS } from "@/lib/census";
import { db } from "@/lib/db";
import { areaOf, guardReports, KINDS_OF_REPORT, type Kind, linesOf, MAX_PRINT, MAX_ROWS, places, readFilter, summary, toQuery } from "@/lib/report";

export const dynamic = "force-dynamic";

export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardReports(), q = await searchParams, one = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : ""), f = readFilter(one);
  const [list, s] = await Promise.all([places(who), summary(who, f)]), donors = f.kind === "donors";
  const { rows: log } = who.role === "super" ? await db.query("select id, to_char(at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, actor, what, how, count from report_log order by id desc limit 50") : { rows: [] };
  const states = [...new Set(list.map((p) => p.state))], lines = linesOf(f, s);
  return (
    <>
      <Bar who={who} now="reports" />
      <main className="abody">
        <h1>रिपोर्ट</h1>
        <p>आपका क्षेत्र: {areaOf(who)}</p>
        <nav className="stages" aria-label="रिपोर्ट">{(Object.entries(KINDS_OF_REPORT) as [Kind, string][]).map(([k, l]) => <a key={k} href={`/admin/reports?${toQuery({ ...f, kind: k })}`} aria-current={k === f.kind ? "page" : undefined}>{l}</a>)}</nav>
        <form className="find pick">
          <input type="hidden" name="kind" value={f.kind} />
          {["super", "national"].includes(who.role) && <label><span>राज्य</span><select name="state" defaultValue={f.state}><option value="">सभी</option>{states.map((x) => <option key={x} value={x}>{areaName(x, "hi")}</option>)}</select></label>}
          {who.role !== "district" && <label><span>जिला</span><select name="district" defaultValue={f.district}><option value="">सभी</option>{states.map((x) => <optgroup key={x} label={areaName(x, "hi")}>{list.filter((p) => p.state === x).map((p) => <option key={p.district} value={p.district}>{areaName(p.district, "hi")}</option>)}</optgroup>)}</select></label>}
          {donors ? <label><span>ब्लड ग्रुप</span><select name="blood" defaultValue={f.blood}><option value="">सभी</option>{BLOOD.filter((b) => b.value !== "unknown").map((b) => <option key={b.value} value={b.value}>{b.label.hi}</option>)}</select></label>
            : f.kind !== "seniors" && <label><span>स्थिति</span><select name="status" defaultValue={f.status}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.hi}</option>)}<option value="all">सभी</option></select></label>}
          <button className="btn dark">देखें</button>
        </form>
        {one("note") === "big" && <p className="note bad" role="alert">{MAX_ROWS.toLocaleString("en-IN")} से ज्यादा सदस्य एक फाइल में नहीं आ सकते। राज्य या जिला चुनें।</p>}
        {donors && <p>केवल सत्यापित परिवारों के 18 से 60 वर्ष के वे सदस्य, जिनके परिवार ने रक्तदान की सहमति दी है।</p>}
        {f.kind === "seniors" && <p>सत्यापित परिवारों के 60 वर्ष और उससे अधिक उम्र के सदस्य। सबसे बड़े सदस्य का नाम पहले है।</p>}
        {f.kind === "outstation" && <p>वे परिवार जो विदेश में रहते हैं, या जिन्होंने फॉर्म में दूसरे राज्य या विदेश में रहने वाले सदस्य बताए हैं।</p>}
        {s.members ? (
          <>
            <Totals s={s} kind={f.kind} />
            <p className="tools"><a className="btn" href={`/admin/reports/excel?${toQuery(f)}`}>Excel डाउनलोड करें</a>{lines <= MAX_PRINT ? <a className="btn dark" href={`/admin/reports/print?${toQuery(f)}`} target="_blank">PDF के लिए सूची खोलें</a> : <span>PDF में {MAX_PRINT.toLocaleString("en-IN")} तक नाम आते हैं। जिला चुनें या Excel लें।</span>}</p>
            <p className="hint">इन फाइलों में परिवारों की निजी जानकारी है। इन्हें WhatsApp ग्रुप में न भेजें और काम पूरा होने पर हटा दें। हर रिपोर्ट का रिकॉर्ड रखा जाता है।</p>
          </>
        ) : <p>इस चुनाव में कोई नाम नहीं है।</p>}
        {who.role === "super" && <section className="part"><h2>किसने रिपोर्ट ली</h2><ul className="kin">{log.length ? log.map((x) => <li key={x.id}><p className="meta">{x.at}, {x.actor}</p><p>{x.how}: {x.what}, {x.count} नाम</p></li>) : <li><p>अभी तक किसी ने नहीं।</p></li>}</ul></section>}
      </main>
    </>
  );
}
