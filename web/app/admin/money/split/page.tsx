import Link from "next/link";
import { redirect } from "next/navigation";
import { payOut } from "../actions";
import Tabs from "../Tabs";
import Bar from "../../Bar";
import Sure from "@/components/Sure";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { finance } from "@/lib/pay";
import { readPeriod } from "@/lib/period";
import { rupees } from "@/lib/rupees";
import { payouts, work } from "@/lib/sanskar";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { paid: "भुगतान दर्ज हो गया।", reference: "बैंक या UPI का लेनदेन क्रमांक लिखें।", moved: "इस बीच राशि बदल गई है। नीचे नई राशि देखें।" };

export default async function Split({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const get = reader(await searchParams), q = readPeriod(get), raw = get("note"), [list, all, past] = await Promise.all([work(q.from, q.to), work("2000-01-01", "2999-12-31"), payouts()]);
  const add = (l: typeof list, k: (x: (typeof list)[number]) => number) => l.reduce((n, x) => n + k(x), 0), open = all.filter((x) => !x.settled), ids = [...new Set(open.map((x) => x.acharya_id))];
  return (
    <>
      <Bar who={who} now="money" />
      <main className="abody">
        <h1>आचार्य का हिस्सा और कल्याण कोष</h1><Tabs who={who} now="/admin/money/split" />
        {Object.hasOwn(NOTES, raw) && <p className={raw === "paid" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p>दक्षिणा का 80% आचार्य को और 20% कल्याण कोष में जाता है। यात्रा व्यय पूरा आचार्य को मिलता है। संस्कार संपन्न होने और पूरा भुगतान आने के बाद ही वह यहां जुड़ता है। निःशुल्क संस्कार में आचार्य का हिस्सा, यात्रा और किट का खर्च कल्याण कोष से जाता है।</p>
        <h2 className="gap">आचार्यों को अभी देना है</h2>
        {ids.length ? <ul className="list">{ids.map((id) => { const l = open.filter((x) => x.acharya_id === id), due = add(l, (x) => x.toAcharya); return (
          <li key={id}><h2>{l[0].acharya}: {rupees(due)}</h2><p>{l.length} संस्कार, <a href={`tel:${l[0].acharya_phone}`}>{l[0].acharya_phone}</a></p><p className="meta">{l.map((x) => `${x.name_hi} ${x.ref}: ${rupees(x.toAcharya)}`).join("; ")}</p>
            <Sure act={payOut} className="find" ask={`क्या ${l[0].acharya} को ${rupees(due)} भेज दिए गए हैं? यह केवल दर्ज करता है, पैसे नहीं भेजता।`}><input type="hidden" name="acharya" value={id} /><input type="hidden" name="amount" value={due} /><input type="hidden" name="from" value={q.from} /><input type="hidden" name="to" value={q.to} /><label><span>बैंक या UPI का लेनदेन क्रमांक</span><input name="reference" maxLength={80} required /></label><button className="btn dark">भुगतान दर्ज करें</button></Sure></li>); })}</ul> : <p>किसी आचार्य का भुगतान बाकी नहीं है।</p>}
        <h2 className="gap">इस समय का हिसाब</h2>
        <form className="find pick" action="/admin/money/split"><label><span>संस्कार की तारीख से</span><input type="date" name="from" defaultValue={q.from} /></label><label><span>तारीख तक</span><input type="date" name="to" defaultValue={q.to} /></label><button className="btn">दिखाएं</button></form>
        <dl className="sums money"><div><dd>{rupees(add(list, (x) => x.toAcharya))}</dd><dt>आचार्यों को</dt></div><div><dd>{rupees(add(list.filter((x) => !x.free), (x) => x.toFund))}</dd><dt>कल्याण कोष में आया</dt></div><div><dd>{rupees(-add(list.filter((x) => x.free), (x) => x.toFund))}</dd><dt>निःशुल्क सेवा पर खर्च</dt></div></dl>
        {list.length > 0 && <div className="scroll"><table className="rows"><thead><tr>{["तारीख", "संस्कार", "आचार्य", "दक्षिणा", "यात्रा", "आचार्य को", "कल्याण कोष", "दिया?"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{list.map((x) => <tr key={x.id}><td>{showDay(x.day, "hi")}</td><td><Link href={`/admin/bookings/${x.id}`}>{x.name_hi}</Link>{x.free && " (निःशुल्क)"}</td><td>{x.acharya}</td><td className="num">{rupees(x.dakshina)}</td><td className="num">{rupees(x.travel)}</td><td className="num">{rupees(x.toAcharya)}</td><td className="num">{rupees(x.toFund)}</td><td>{x.settled ? "हां" : "बाकी"}</td></tr>)}</tbody></table></div>}
        {past.length > 0 && <><h2 className="gap">दिए गए भुगतान</h2><ul className="list">{past.map((p) => <li key={p.id}><p className="meta">{showDay(p.at, "hi")}, {p.actor}</p><p><strong>{p.name}: {rupees(p.amount)}</strong>, {p.reference}</p></li>)}</ul></>}
      </main>
    </>
  );
}
