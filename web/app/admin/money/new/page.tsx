import Link from "next/link";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { takePayment } from "../actions";
import Tabs from "../Tabs";
import Bar from "../../Bar";
import { isId, reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { bill, finance } from "@/lib/pay";
import { CAUSES, HOWS, isPurpose, PURPOSES, rupees } from "@/lib/rupees";
import { staffBooking } from "@/lib/sanskar";
import { settingOrOff } from "@/lib/setting";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { missing: "जरूरी जानकारी अधूरी है। राशि पूरे रुपयों में लिखें।", cash: "कानून के अनुसार 2 लाख रुपये या उससे ज्यादा नकद नहीं लिया जा सकता। बैंक, UPI या चेक से लें।", reference: "UPI, बैंक या चेक का लेनदेन क्रमांक लिखें।", phone: "मोबाइल नंबर सही नहीं है।", pan: "पैन 10 अक्षरों का होता है, जैसे ABCDE1234F।", family: "यह परिवार क्रमांक नहीं मिला।", due: "बाकी राशि से ज्यादा नहीं लिया जा सकता।", none: "इसका कोई भुगतान बाकी नहीं है।" };

export default async function NewPayment({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff(), q = reader(await searchParams), purpose = q("purpose"), item = q("item"), raw = q("note");
  if (!isPurpose(purpose) || (!finance(who) && !(purpose === "sanskar" && (await staffBooking(who, item))))) redirect("/admin/families");
  const free = purpose === "donation", b = free ? null : isId(item) ? await bill(purpose, item) : null, s = await settingOrOff();
  return (
    <>
      <Bar who={who} now={finance(who) ? "money" : "bookings"} />
      <main className="abody">
        <h1>{free ? "दान की रसीद काटें" : `भुगतान लें: ${PURPOSES[purpose].hi}`}</h1>
        {finance(who) && <Tabs who={who} now={free ? "/admin/money/new" : ""} />}
        {Object.hasOwn(NOTES, raw) && <p className="note bad" role="alert">{NOTES[raw]}</p>}
        {!free && !b?.due ? <p>इसका कोई भुगतान बाकी नहीं है। <Link href={purpose === "sanskar" ? `/admin/bookings/${item}` : "/admin/money"}>वापस जाएं</Link></p> : (
          <form action={takePayment} className="aform">
            <input type="hidden" name="purpose" value={purpose} /><input type="hidden" name="item" value={item} /><input type="hidden" name="key" value={randomUUID()} />
            {b && <div className="wide"><p><strong>{b.name}</strong>, {b.phone}</p><dl className="facts">{b.lines.map((x, i) => <div key={i}><dt>{x.hi}</dt><dd>{rupees(x.amount)}</dd></div>)}<div><dt>लेना बाकी है</dt><dd><strong>{rupees(b.due)}</strong></dd></div></dl></div>}
            {free && <><label><span>नाम, जैसा रसीद पर चाहिए *</span><input name="name" maxLength={100} required /></label><label><span>मोबाइल नंबर *</span><input name="phone" type="tel" maxLength={25} required /></label><label><span>शहर या गांव</span><input name="place" maxLength={120} /></label><label><span>किस काम के लिए *</span><select name="cause">{CAUSES.map((c) => <option key={c.value} value={c.value}>{c.label.hi}</option>)}</select></label><label><span>परिवार क्रमांक (सदस्य हों तो)</span><input name="family" maxLength={20} /></label>{s.tax && <label><span>पैन (आयकर छूट के लिए)</span><input name="pan" maxLength={10} /></label>}</>}
            <label><span>मिली राशि (रुपये) *</span><input name="amount" inputMode="numeric" defaultValue={b?.due ?? ""} required /></label>
            <label><span>कैसे मिली *</span><select name="how">{(["cash", "upi", "bank", "cheque"] as const).map((h) => <option key={h} value={h}>{HOWS[h].hi}</option>)}</select></label>
            <label className="wide"><span>लेनदेन क्रमांक (नकद न हो तो जरूरी)</span><input name="reference" maxLength={80} /></label>
            <p className="wide hint">पैसे हाथ में या खाते में आने के बाद ही रसीद काटें। चेक की रसीद चेक जमा होने के बाद काटें। विदेशी नागरिक या विदेशी संस्था से दान न लें।</p>
            <div className="wide"><button className="btn">रसीद काटें</button></div>
          </form>
        )}
      </main>
    </>
  );
}
