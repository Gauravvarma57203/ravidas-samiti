import Link from "next/link";
import { redirect } from "next/navigation";
import Bar from "../Bar";
import Sums from "./Sums";
import Tabs from "./Tabs";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { mode } from "@/lib/gateway";
import { finance, ledger, toReturn, totals, unsentRefunds } from "@/lib/pay";
import { periodQuery, readPeriod } from "@/lib/period";
import { HOWS, howText, PURPOSES, receiptName, rupees, type Purpose } from "@/lib/rupees";
import { unpaidDone } from "@/lib/sanskar";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const MODE = { off: "ऑनलाइन भुगतान की कुंजी अभी नहीं लगी है। कार्यालय में लिए गए भुगतान की रसीदें काम करती हैं।", demo: "वेबसाइट अभ्यास मोड में है। ऑनलाइन भुगतान नकली हैं और हिसाब में नहीं गिने जाते।", test: "भुगतान कंपनी की टेस्ट कुंजी लगी है। ऑनलाइन भुगतान नकली हैं और हिसाब में नहीं गिने जाते।", live: "" }, SHOW = 100;

export default async function Money({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const q = readPeriod(reader(await searchParams)), [s, list, extra, sent, owed] = await Promise.all([totals(q.from, q.to, q.test), ledger(q, SHOW + 1), toReturn(), unsentRefunds(), unpaidDone()]), m = mode();
  return (
    <>
      <Bar who={who} now="money" />
      <main className="abody">
        <h1>भुगतान और हिसाब</h1>
        <Tabs who={who} now="/admin/money" />
        {MODE[m] && <p className="note">{MODE[m]}</p>}
        {extra.length + sent.length + owed.length > 0 && <section className="part"><h2>ध्यान दें</h2><ul className="kin">
          {extra.map((x) => <li key={`e${x.payment}`}><h3><Link href={`/admin/money/${x.payment}`}>{rupees(x.extra)} वापस करने हैं</Link></h3><p>{x.name}, {PURPOSES[x.purpose].hi}. बुकिंग रद्द हुई है या जरूरत से ज्यादा जमा है। रिफंड नीति के अनुसार राशि तय करें।</p></li>)}
          {sent.map((x, i) => <li key={`s${i}`}><h3><Link href={`/admin/money/${x.payment_id}`}>{rupees(x.amount)} का रिफंड अभी पूरा नहीं हुआ</Link></h3><p>{x.name}{x.note && `. ${x.note}`}</p></li>)}
          {owed.map((x) => <li key={`o${x.id}`}><h3><Link href={`/admin/bookings/${x.id}`}>{rupees(x.owed)} आना बाकी है</Link></h3><p>{x.name}, संस्कार संपन्न हो चुका है। क्रमांक {x.ref}</p></li>)}
        </ul></section>}
        <form className="find pick" action="/admin/money">
          <label><span>तारीख से</span><input type="date" name="from" defaultValue={q.from} /></label><label><span>तारीख तक</span><input type="date" name="to" defaultValue={q.to} /></label>
          <label><span>काम</span><select name="purpose" defaultValue={q.purpose}><option value="">सभी</option>{(Object.keys(PURPOSES) as Purpose[]).map((k) => <option key={k} value={k}>{PURPOSES[k].hi}</option>)}</select></label>
          <label><span>तरीका</span><select name="how" defaultValue={q.how}><option value="">सभी</option>{Object.entries(HOWS).map(([k, v]) => <option key={k} value={k}>{v.hi}</option>)}</select></label>
          <label><span>नाम, नंबर या रसीद क्रमांक</span><input name="find" defaultValue={q.find} maxLength={60} /></label>
          {m !== "off" && m !== "live" && <label><span>कौन से भुगतान</span><select name="test" defaultValue={q.test ? "1" : ""}><option value="">असली</option><option value="1">अभ्यास वाले</option></select></label>}
          <button className="btn">दिखाएं</button>
        </form>
        <p>{showDay(q.from, "hi")} से {showDay(q.to, "hi")}{q.test && ", केवल अभ्यास के भुगतान"}</p>
        <Sums s={s} />
        <p className="tools"><a className="btn" href={`/admin/money/excel?${periodQuery(q)}`}>Excel डाउनलोड करें</a><Link href={`/admin/money/print?${periodQuery(q)}`}>प्रिंट या PDF</Link></p>
        {list.length ? <ul className="list">{list.slice(0, SHOW).map((p) => <li key={p.id}><p className="meta">{receiptName(p)}, {showDay(p.paid!, "hi")}, {howText(p.how, p.method, "hi")}</p><h2><Link href={`/admin/money/${p.id}`}>{rupees(p.amount)}, {p.name}</Link></h2><p>{p.lines[0].hi}{p.back > 0 && `. ${rupees(p.back)} वापस`}</p></li>)}</ul> : <p>इस समय का कोई भुगतान नहीं मिला।</p>}
        {list.length > SHOW && <p className="hint">पहले {SHOW} भुगतान दिखाए गए हैं। पूरी सूची Excel में मिलेगी।</p>}
      </main>
    </>
  );
}
