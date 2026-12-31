import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "../../Bar";
import { CodeButton, Remove } from "../../families/Tools";
import { removeTemple, templeCode, templeStep } from "../actions";
import TempleView from "@/components/TempleView";
import { history, version } from "@/lib/account";
import { guardStaff } from "@/lib/auth";
import { STATUS } from "@/lib/census";
import { may } from "@/lib/steps";
import { templeFor } from "@/lib/temple";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", done: "स्थिति बदल दी गई।", no: "आपको इसकी अनुमति नहीं है।", reason: "लौटाने का कारण लिखें, ताकि सुधार हो सके।", moved: "इस बीच जानकारी बदल गई है। नीचे फिर से देखें, फिर आगे बढ़ें।" };

export default async function TemplePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), { id } = await params, raw = String((await searchParams).note ?? "");
  // Read the version first: if the details change in between, the step below is refused instead of approving unseen data.
  const at = await version("temple", id), f = await templeFor(who, id);
  if (!f || !at) notFound();
  const past = await history("temple", id);
  const hidden = <><input type="hidden" name="id" value={f.id} /><input type="hidden" name="at" value={at} /></>;
  const button = (what: "recommend" | "approve" | "seen", label: string) => may(who.role, what, f) && <form action={templeStep}>{hidden}<input type="hidden" name="what" value={what} /><button className="btn">{label}</button></form>;
  return (
    <>
      <Bar who={who} now="temples" />
      <main className="abody">
        <p><Link href="/admin/temples">सभी मंदिर और कार्यालय</Link></p>
        <h1>{f.name}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={["saved", "done"].includes(raw) ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{STATUS[f.status].hi}</strong>{f.changed && ", नए बदलाव हुए हैं"}. पंजीयन क्रमांक {f.ref}. {f.offline ? "कागजी फॉर्म से दर्ज" : "ऑनलाइन दर्ज"}.</p>
        {f.note && <p>लौटाने का कारण: {f.note}</p>}
        <div className="steps">
          {may(who.role, "recommend", f) && <p>अनुशंसा से पहले दर्ज नंबर पर फोन करें और पक्का करें कि भरने वाला इस मंदिर या कार्यालय का पदाधिकारी है।</p>}
          {may(who.role, "seen", f) && <p>वेबसाइट पर अभी पुरानी जानकारी दिख रही है। बदलाव सही हों तो नीचे का बटन दबाएं, तब नई जानकारी दिखेगी।</p>}
          {button("recommend", "अनुशंसा करें")}{button("approve", "सत्यापित करें और वेबसाइट पर दिखाएं")}{button("seen", "बदलाव वेबसाइट पर दिखाएं")}
          {may(who.role, "return", f) && <form action={templeStep} className="back">{hidden}<input type="hidden" name="what" value="return" /><label><span>क्या सुधारना है? (मंदिर या कार्यालय को दिखेगा)</span><input name="note" maxLength={500} /></label><button className="btn dark">सुधार के लिए लौटाएं</button></form>}
          {!(who.role === "ward" && f.status === "approved") && <p><Link href={`/admin/temples/${f.id}/edit`}>जानकारी बदलें</Link></p>}
        </div>
        <TempleView f={f} lang="hi" />
        {who.role !== "ward" && <section className="part"><h2>मंदिर या कार्यालय का लॉगिन</h2><div><p>{f.hasLogin ? "पासवर्ड बन चुका है। भूल जाएं तो नया कोड दें।" : "अभी पासवर्ड नहीं बना है। लॉगिन के लिए कोड दें।"}</p><CodeButton id={f.id} act={templeCode} /></div></section>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
        {who.role === "super" && <Remove id={f.id} act={removeTemple} label="पंजीयन हटाएं" ask={`"${f.name}" का पंजीयन हमेशा के लिए हटाएं? इसे वापस नहीं लाया जा सकता।`} />}
      </main>
    </>
  );
}
