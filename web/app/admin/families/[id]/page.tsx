import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "../../Bar";
import { step } from "../actions";
import { CodeButton, Remove } from "../Tools";
import FamilyView from "@/components/FamilyView";
import FeeState from "@/components/FeeState";
import { finance } from "@/lib/pay";
import { history, version } from "@/lib/account";
import { guardStaff } from "@/lib/auth";
import { STATUS } from "@/lib/census";
import { familyFor } from "@/lib/family";
import { may } from "@/lib/steps";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", done: "स्थिति बदल दी गई।", no: "आपको इसकी अनुमति नहीं है।", reason: "लौटाने का कारण लिखें, ताकि परिवार सुधार कर सके।", moved: "इस बीच जानकारी बदल गई है। नीचे फिर से देखें, फिर आगे बढ़ें।" };

export default async function FamilyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), { id } = await params, raw = String((await searchParams).note ?? "");
  // Read the version first: if the details change in between, the step below is refused instead of approving unseen data.
  const at = await version("family", id);
  const f = await familyFor(who, id);
  if (!f || !at) notFound();
  const past = await history("family", id);
  const hidden = <><input type="hidden" name="id" value={f.id} /><input type="hidden" name="at" value={at} /></>;
  const button = (what: "recommend" | "approve" | "seen", label: string) => may(who.role, what, f) && <form action={step}>{hidden}<input type="hidden" name="what" value={what} /><button className="btn">{label}</button></form>;
  return (
    <>
      <Bar who={who} now="families" />
      <main className="abody">
        <p><Link href="/admin/families">सभी परिवार</Link></p>
        <h1>{f.members[0]?.name}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={["saved", "done"].includes(raw) ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{STATUS[f.status].hi}</strong>{f.changed && ", परिवार ने नए बदलाव किए हैं"}. परिवार क्रमांक {f.ref}. {f.offline ? "कागजी फॉर्म से दर्ज" : "ऑनलाइन दर्ज"}.</p>
        {f.note && <p>लौटाने का कारण: {f.note}</p>}
        <div className="steps">
          {may(who.role, "recommend", f) && <p>अनुशंसा से पहले परिवार को दर्ज नंबर पर फोन करें और पक्का करें कि जानकारी सही है।</p>}
          {button("recommend", "अनुशंसा करें")}{button("approve", "सत्यापित करें")}{button("seen", "बदलाव देख लिए")}
          {may(who.role, "return", f) && <form action={step} className="back">{hidden}<input type="hidden" name="what" value="return" /><label><span>क्या सुधारना है? (परिवार को दिखेगा)</span><input name="note" maxLength={500} /></label><button className="btn dark">सुधार के लिए लौटाएं</button></form>}
          {!(who.role === "ward" && f.status === "approved") && <p><Link href={`/admin/families/${f.id}/edit`}>जानकारी बदलें</Link></p>}
          {f.status === "approved" && finance(who) && <FeeState purpose="membership" item={f.id} />}
          {f.status === "approved" && <p><Link href={`/admin/families/${f.id}/cards`}>सदस्यता कार्ड देखें और प्रिंट करें</Link></p>}
        </div>
        <FamilyView f={f} lang="hi" />
        {who.role !== "ward" && <section className="part"><h2>परिवार का लॉगिन</h2><div><p>{f.hasLogin ? "परिवार ने पासवर्ड बना लिया है। भूल जाए तो नया कोड दें।" : "परिवार ने अभी पासवर्ड नहीं बनाया है। लॉगिन के लिए कोड दें।"}</p><CodeButton id={f.id} /></div></section>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
        {who.role === "super" && <Remove id={f.id} label="परिवार हटाएं" ask={`"${f.members[0]?.name ?? f.ref}" का पूरा परिवार हमेशा के लिए हटाएं? इसे वापस नहीं लाया जा सकता।`} />}
      </main>
    </>
  );
}
