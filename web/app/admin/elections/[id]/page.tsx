import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { savePost, saveResult } from "../actions";
import ElectionForm from "../ElectionForm";
import Bar from "../../Bar";
import Sure from "@/components/Sure";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { areaOf, candidatesOf, CSTATUS, electionById, elogOf, postsOf, STAGE } from "@/lib/elections";
import { finance } from "@/lib/pay";
import { showDay } from "@/lib/store";
import { practice, turnout } from "@/lib/voting";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", made: "चुनाव बन गया। अब पद जोड़ें।", result: "परिणाम घोषित हो गया।", counted: "गिनती हो गई। अब निर्वाचित नाम चुनकर परिणाम घोषित करें।", missing: "सभी जरूरी खाने सही भरें।", order: "तारीखें क्रम में हों: नामांकन, नाम वापसी, फिर मतदान।", locked: "परिणाम घोषित हो चुका है, इसलिए यह बदला नहीं जा सकता।", fee: "नामांकन आने के बाद शुल्क नहीं बदला जा सकता।", voted: "मतदान शुरू होने के बाद तारीख और समय नहीं बदले जा सकते।", used: "इस पद पर नामांकन हैं, इसलिए इसे हटाया नहीं जा सकता।", early: "अभी मतदान बंद नहीं हुआ है, या गिनती नहीं हो सकती।", votes: "हर उम्मीदवार के मत लिखें। ऑनलाइन अभ्यास में पहले गिनती करें।", seats: "हर पद पर कम से कम एक और तय संख्या तक ही निर्वाचित नाम चुनें।", lower: "निर्वाचित नाम के मत किसी दूसरे उम्मीदवार से कम नहीं हो सकते।", reason: "कारण लिखें।", none: "इस क्षेत्र में अभी कोई मतदाता नहीं है।" };
const GOOD = ["saved", "made", "result", "counted"];
export default async function ElectionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const e = await electionById((await params).id, true), raw = reader(await searchParams)("note");
  if (!e) notFound();
  const [posts, people, past, t] = await Promise.all([postsOf(e.id), candidatesOf(e.id, true), elogOf(e.id), turnout(e.id)]), hidden = <input type="hidden" name="election" value={e.id} />, live = practice() && e.online, over = ["poll", "counting"].includes(e.stage);
  return (
    <>
      <Bar who={who} now="elections" />
      <main className="abody"><p><Link href="/admin/elections">सभी चुनाव</Link></p><h1>{e.title_hi}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={GOOD.includes(raw) ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{STAGE[e.stage].hi}</strong>. {areaOf(e, "hi")}. मतदान {showDay(e.poll_day, "hi")}.{!e.published && " वेबसाइट पर अभी नहीं दिखता।"}</p>
        <p className="tools"><a className="btn" href={`/admin/elections/${e.id}/excel`}>मतदाता सूची (Excel)</a>{e.published && <a href={`/hi/organization/elections/${e.id}`} target="_blank">वेबसाइट पर देखें</a>}</p>
        <section className="part"><h2>पद</h2><div>{posts.length ? <ul className="kin">{posts.map((p) => <li key={p.id}><h3>{p.name_hi}</h3><p>{p.seats} पद, {people.filter((c) => c.post_id === p.id && c.status === "accepted").length} स्वीकृत उम्मीदवार</p>{!people.some((c) => c.post_id === p.id) && !e.result && <form action={savePost}>{hidden}<input type="hidden" name="id" value={p.id} /><input type="hidden" name="what" value="drop" /><button className="undo">पद हटाएं</button></form>}</li>)}</ul> : <p>अभी कोई पद नहीं जोड़ा। नामांकन पद जोड़ने के बाद ही आ सकते हैं।</p>}
          {!e.result && <form action={savePost} className="aform">{hidden}<label><span>पद का नाम, हिंदी</span><input name="name_hi" maxLength={120} required /></label><label><span>नाम, अंग्रेजी</span><input name="name_en" maxLength={120} /></label><label><span>कितने लोग चुने जाएंगे?</span><input name="seats" inputMode="numeric" defaultValue={1} /></label><label><span>सूची में क्रम</span><input name="sort" inputMode="numeric" defaultValue={posts.length + 1} /></label><div className="wide"><button className="btn dark">पद जोड़ें</button></div></form>}</div></section>
        <section className="part"><h2>नामांकन</h2>{people.length ? <ul className="kin">{people.map((c) => <li key={c.id}><p className="meta">{c.ref}, {showDay(c.at, "hi")}, {CSTATUS[c.status].hi}</p><h3><Link href={`/admin/elections/candidate/${c.id}`}>{c.name}</Link></h3><p>{c.post_hi}, {c.city}</p></li>)}</ul> : <div><p>अभी कोई नामांकन नहीं है।</p></div>}</section>
        {live && <section className="part"><h2>अभ्यास मतदान</h2><div><p><strong>यह केवल अभ्यास है।</strong> मतदान {e.from_hour} बजे से {e.to_hour} बजे तक, {showDay(e.poll_day, "hi")} को। अभी {t.codes} कोड बने हैं और {t.voted} मत पड़े हैं। किसने किसे मत दिया, यह कहीं दर्ज नहीं होता।</p>
          {!e.result && <><form action={`/admin/elections/${e.id}/codes`} method="post"><p>कोड केवल एक बार दिखते हैं। फिर से बनाने पर जिन्होंने मतदान नहीं किया, उनके पुराने कोड बेकार हो जाते हैं।</p><p><button className="btn dark">मतदान कोड बनाएं और Excel लें</button></p></form>{over && <form action={saveResult}>{hidden}<input type="hidden" name="what" value="count" /><p><button className="btn">मतदान बंद होने के बाद गिनती करें</button></p></form>}</>}</div></section>}
        {over && !e.result && <section className="part"><h2>परिणाम</h2><div><p>{live ? "गिनती के बाद निर्वाचित नाम चुनें।" : "मतदान केंद्र पर गिने गए मत लिखें और निर्वाचित नाम चुनें।"} घोषित करते ही परिणाम वेबसाइट पर दिखेगा।</p>
          <Sure act={saveResult} ask="परिणाम घोषित करें? यह तुरंत वेबसाइट पर दिखेगा।">{hidden}<input type="hidden" name="what" value="result" />
            {posts.map((p) => <div key={p.id}><h3 className="gap">{p.name_hi} ({p.seats} पद)</h3><div className="scroll"><table className="rows"><thead><tr><th scope="col">उम्मीदवार</th><th scope="col">मत</th><th scope="col">निर्वाचित</th></tr></thead><tbody>{people.filter((c) => c.post_id === p.id && c.status === "accepted").map((c) => <tr key={c.id}><td>{c.name}</td><td>{live ? c.votes ?? "गिनती बाकी" : <input name={`v-${c.id}`} inputMode="numeric" defaultValue={c.votes ?? ""} aria-label={`${c.name}: मत`} />}</td><td><label className="tick"><input type="checkbox" name={`w-${c.id}`} aria-label={`${c.name} निर्वाचित`} /></label></td></tr>)}<tr><td>इनमें से कोई नहीं</td><td>{live ? p.nota ?? "गिनती बाकी" : <input name={`n-${p.id}`} inputMode="numeric" defaultValue={p.nota ?? 0} aria-label={`${p.name_hi}: इनमें से कोई नहीं`} />}</td><td /></tr></tbody></table></div></div>)}
            <p className="gap"><button className="btn dark">परिणाम घोषित करें</button></p></Sure></div></section>}
        {e.result && <section className="part"><h2>परिणाम घोषित</h2><div><p>{showDay(e.result, "hi")} को घोषित।</p><Sure act={saveResult} className="aform" ask="घोषित परिणाम वेबसाइट से हटाएं?">{hidden}<input type="hidden" name="what" value="reopen" /><label className="wide"><span>गलती हो तो परिणाम वापस लेने का कारण लिखें</span><input name="note" maxLength={300} /></label><div className="wide"><button className="btn line ink">परिणाम वापस लें</button></div></Sure></div></section>}
        {!e.result && <><h2 className="gap">चुनाव की जानकारी</h2><ElectionForm e={e} /></>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
      </main>
    </>
  );
}
