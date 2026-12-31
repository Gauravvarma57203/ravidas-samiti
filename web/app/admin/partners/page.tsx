import Link from "next/link";
import { redirect } from "next/navigation";
import { saveTradeSettings } from "./actions";
import Bar from "../Bar";
import { reader, type Search } from "@/lib/adminform";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { CATS, type Cat } from "@/lib/cats";
import { staffPartners } from "@/lib/partners";
import { finance } from "@/lib/pay";
import { rupees } from "@/lib/rupees";
import { tradeSetting } from "@/lib/setting";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", number: "संख्या पूरे अंकों में और दी गई सीमा के भीतर लिखें।" };
export default async function Partners({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (who.role === "ward") redirect("/admin/families");
  const raw = reader(await searchParams)("note"), [all, s] = await Promise.all([staffPartners(who), tradeSetting()]), sum = (k: "waiting" | "open") => all.reduce((n, p) => n + p[k], 0);
  const list = [...all].sort((a, b) => b.open + b.waiting - a.open - a.waiting);
  return (
    <>
      <Bar who={who} now="partners" />
      <main className="abody">
        <h1>सहकारी बाजार</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "saved" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p className="tools"><Link href="/admin/requests?kind=partner">नए पार्टनर आवेदन</Link>{finance(who) && <Link href="/admin/partners/packages">विवाह पैकेज</Link>}</p>
        {!s.open && <p className="note">बाजार अभी वेबसाइट पर बंद है। {who.role === "super" ? "नीचे सेटिंग से चालू करें।" : "मुख्य एडमिन इसे चालू कर सकते हैं।"}</p>}
        <dl className="sums"><div><dd>{all.filter((p) => p.live).length}</dd><dt>सत्यापित पार्टनर</dt></div><div><dd>{sum("waiting")}</dd><dt>दरें मंजूरी के लिए</dt></div><div><dd>{sum("open")}</dd><dt>खुली शिकायतें</dt></div></dl>
        {list.length ? <ul className="list">{list.map((p) => <li key={p.id} className={p.barred ? "handled" : ""}><p className="meta">{CATS[p.data.cat as Cat]?.label.hi}, {p.barred ? "रद्द" : p.live ? "वेबसाइट पर है" : "वेबसाइट पर नहीं है"}</p><h2><Link href={`/admin/partners/${p.id}`}>{p.data.name}</Link></h2><p>{placeLine("hi", p.city, p.district, p.state)}. पूरा हुआ काम {rupees(p.total)}{p.votes > 0 && `, रेटिंग ${p.score}/5`}</p>{(p.waiting > 0 || p.open > 0) && <p><strong>{[p.waiting && `मंजूरी के लिए दरें: ${p.waiting}`, p.open && `खुली शिकायतें: ${p.open}`].filter(Boolean).join(", ")}</strong></p>}</li>)}</ul> : <p>अभी कोई पार्टनर नहीं है। आवेदन स्वीकृत होने पर यहां दिखेगा।</p>}
        {who.role === "super" && <form action={saveTradeSettings} className="aform gap"><h2>बाजार की सेटिंग</h2>
          <label className="tick wide"><input type="checkbox" name="open" defaultChecked={s.open} />वेबसाइट पर स्टोर, पैकेज और पार्टनर दिखाएं और ऑर्डर लें</label>
          <label><span>बाजार से कम से कम कितना सस्ता (%, समिति के नियम में 15 से 25)</span><input name="min" inputMode="numeric" defaultValue={s.min} /></label><label><span>कल्याण कोष अंशदान (%, समिति के नियम में 2 से 5)</span><input name="share" inputMode="numeric" defaultValue={s.share} /></label><label><span>वार्षिक संबद्धता शुल्क (रुपये, 0 लिखने पर निःशुल्क)</span><input name="fee" inputMode="numeric" defaultValue={s.fee} /></label>
          <div className="wide"><button className="btn">सहेजें</button></div></form>}
      </main>
    </>
  );
}
