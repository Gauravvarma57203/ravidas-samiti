import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { askAgain, giveBack } from "../actions";
import Bar from "../../Bar";
import Sure from "@/components/Sure";
import type { Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { finance, historyOf, paymentById, refundsOf } from "@/lib/pay";
import { HOWS, howText, PURPOSES, receiptName, rupees } from "@/lib/rupees";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { taken: "भुगतान दर्ज हो गया। रसीद तैयार है।", returned: "रिफंड दर्ज हो गया।", asked: "ताजा स्थिति ले ली गई।", silent: "भुगतान कंपनी से उत्तर नहीं मिला। कुछ देर बाद फिर पूछें।", amount: "राशि पूरे रुपयों में लिखें और तरीका चुनें।", much: "इतनी राशि इस रसीद में नहीं बची है।", missing: "यह रिफंड नहीं हो सकता।", reason: "रिफंड का कारण लिखें।", reference: "UPI, बैंक या चेक का लेनदेन क्रमांक लिखें।" };
const GOOD = ["taken", "returned", "asked"], RSTATE = { sent: "भेजा गया, बैंक से उत्तर बाकी", done: "पूरा हुआ", failed: "नहीं हो पाया" };

export default async function Detail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const p = await paymentById((await params).id), raw = String((await searchParams).note ?? "");
  if (!p) notFound();
  const [back, past] = await Promise.all([refundsOf(p.id), historyOf(p.id)]), left = p.amount - p.back, paid = p.status === "paid";
  const link = p.item && { sanskar: `/admin/bookings/${p.item}`, match: `/admin/requests/${p.item}`, membership: `/admin/families/${p.item}`, hall: null, wedding: null, donation: null, yatra: null, election: `/admin/elections/candidate/${p.item}`, affiliation: `/admin/partners/${p.item}`, share: `/admin/partners/${p.item}` }[p.purpose];
  return (
    <>
      <Bar who={who} now="money" />
      <main className="abody">
        <p><Link href="/admin/money">भुगतान और हिसाब</Link></p>
        <h1>{rupees(p.amount)}, {p.name}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={GOOD.includes(raw) ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        {p.test && <p className="note bad">यह अभ्यास का भुगतान है। कोई पैसा नहीं आया।</p>}
        <dl className="facts"><div><dt>स्थिति</dt><dd>{paid ? `भुगतान मिला, रसीद ${receiptName(p)}` : p.status === "created" ? "भुगतान बाकी" : "बंद, भुगतान नहीं मिला"}</dd></div><div><dt>काम</dt><dd>{PURPOSES[p.purpose].hi}{link && <>, <Link href={link}>खोलें</Link></>}</dd></div>{p.lines.map((x, i) => <div key={i}><dt>{x.hi}</dt><dd>{rupees(x.amount)}</dd></div>)}<div><dt>मोबाइल</dt><dd><a href={`tel:${p.phone}`}>{p.phone}</a></dd></div><div><dt>तरीका</dt><dd>{howText(p.how, p.method, "hi")}{p.taken_by && `, लेने वाले ${p.taken_by}`}</dd></div>{(p.reference || p.gateway_id) && <div><dt>लेनदेन क्रमांक</dt><dd>{p.reference || p.gateway_id}</dd></div>}<div><dt>तारीख</dt><dd>{showDay(p.paid ?? p.made, "hi")}</dd></div></dl>
        <div className="tools">{paid && <a className="btn" href={`/hi/pay/${p.token}`} target="_blank">रसीद देखें और छापें</a>}{(!paid || back.some((r) => r.status === "sent")) && p.how === "online" && <form action={askAgain}><input type="hidden" name="id" value={p.id} /><button>भुगतान कंपनी से स्थिति पूछें</button></form>}</div>
        {back.length > 0 && <section className="part"><h2>रिफंड</h2><ul className="kin">{back.map((r) => <li key={r.id}><h3>{rupees(r.amount)}, {RSTATE[r.status]}</h3><p>{r.reason}. {HOWS[r.how].hi}{(r.reference || r.gateway_id) && `, ${r.reference || r.gateway_id}`}</p><p className="meta">{showDay(r.at, "hi")}, {r.actor}{r.note && `. कंपनी का उत्तर: ${r.note}`}</p></li>)}</ul></section>}
        {paid && left > 0 && <section className="part"><h2>राशि वापस करें</h2><div><p>इस रसीद में से {rupees(left)} तक वापस किए जा सकते हैं। गलत रसीद कट गई हो तो पूरी राशि वापस दिखाएं और कारण में “गलत रसीद” लिखें। रसीद कभी हटती नहीं है।</p>
          <Sure act={giveBack} className="aform" ask="यह राशि वापस करें? ऑनलाइन रिफंड भेजने के बाद रोका नहीं जा सकता।"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="key" value={randomUUID()} />
            <label><span>राशि (रुपये)</span><input name="amount" inputMode="numeric" defaultValue={left} required /></label>
            <label><span>कैसे वापस होगी</span><select name="how" defaultValue={p.how === "online" ? "online" : p.how}>{p.how === "online" && <option value="online">ऑनलाइन, उसी खाते में</option>}{(["cash", "upi", "bank", "cheque"] as const).map((h) => <option key={h} value={h}>{HOWS[h].hi}</option>)}</select></label>
            <label><span>कारण (रसीद पर दिखेगा)</span><input name="reason" maxLength={200} required /></label><label><span>लेनदेन क्रमांक (UPI, बैंक या चेक)</span><input name="reference" maxLength={80} /></label>
            <div className="wide"><button className="btn dark">राशि वापस करें</button></div></Sure></div></section>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
      </main>
    </>
  );
}
