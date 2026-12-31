import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { decideCandidate } from "../../actions";
import Bar from "../../../Bar";
import FeeState from "@/components/FeeState";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { candidateById, CSTATUS, electionById } from "@/lib/elections";
import { familyById } from "@/lib/family";
import { finance } from "@/lib/pay";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { done: "दर्ज हो गया।", fee: "पहले नामांकन शुल्क लें।", moved: "यह नामांकन अब बदला नहीं जा सकता।", reason: "अस्वीकार करने का कारण लिखें।" };
export default async function CandidatePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const c = await candidateById((await params).id), raw = reader(await searchParams)("note"), e = c ? await electionById(c.election_id, true) : null;
  if (!c || !e) notFound();
  const [p, s] = await Promise.all([c.proposer, c.seconder].map((x) => (x ? familyById(x) : null))), before = !e.result && ["soon", "nomination", "scrutiny", "ready"].includes(e.stage), hidden = <input type="hidden" name="id" value={c.id} />;
  return (
    <>
      <Bar who={who} now="elections" />
      <main className="abody"><p><Link href={`/admin/elections/${e.id}`}>{e.title_hi}</Link></p><h1>{c.name}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "done" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{CSTATUS[c.status].hi}</strong>. {c.post_hi}, {c.city}. <a href={`tel:${c.phone}`}>{c.phone}</a>. {c.family_id && <Link href={`/admin/families/${c.family_id}`}>परिवार देखें</Link>}</p>{c.note && <p>कारण: {c.note}</p>}
        <FeeState purpose="election" item={c.id} />
        <section className="part"><h2>नामांकन</h2><div>{c.photo_id ? <img className="mini" src={`/admin/partners/photo/${c.photo_id}`} alt={c.name} /> : <p>फोटो नहीं दी।</p>}<p className="words">{c.data.about}</p></div></section>
        <section className="part"><h2>प्रस्तावक और समर्थक</h2><ul className="kin">{([["प्रस्तावक", p], ["समर्थक", s]] as const).map(([l, f]) => <li key={l}><p className="meta">{l}</p>{f ? <><h3>{f.members[0]?.name}, {f.ref}</h3><p>{f.city}. <a href={`tel:${f.phone}`}>{f.phone}</a></p></> : <p>यह परिवार अब सूची में नहीं है।</p>}</li>)}</ul></section>
        {before && ["new", "accepted", "refused"].includes(c.status) && <div className="steps">{c.status !== "accepted" && c.status !== "refused" && <><p>प्रस्तावक और समर्थक दोनों को फोन करके पक्का करें कि वे सहमत हैं। उम्मीदवार की पहचान का मूल कागज देखें।</p><form action={decideCandidate}>{hidden}<input type="hidden" name="what" value="yes" /><button className="btn">नामांकन स्वीकार करें</button></form></>}
          {c.status !== "refused" && <form action={decideCandidate} className="back">{hidden}<input type="hidden" name="what" value="no" /><label><span>अस्वीकार करने का कारण (उम्मीदवार को दिखेगा)</span><input name="note" maxLength={400} /></label><button className="btn dark">अस्वीकार करें</button></form>}</div>}
      </main>
    </>
  );
}
