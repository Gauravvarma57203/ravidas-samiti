import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { staff } from "@/lib/auth";
import { SKILLS } from "@/lib/apply";
import { REASONS } from "@/lib/contact";
import { NAME, SECTIONS } from "@/lib/content";
import { db } from "@/lib/db";
import { PAGES } from "@/lib/pages";
import { allPosts, bearers, docs, photos, showDay, type Bearer, type Post } from "@/lib/store";
import { addDoc, addPhoto, login, saveBearer, savePage, savePost, toggleHandled } from "./actions";
import Bar, { TABS } from "./Bar";
import Remove from "./Confirm";

export const dynamic = "force-dynamic";

type Tab = keyof typeof TABS;
const KINDS: Record<Post["kind"], string> = { news: "समाचार", event: "कार्यक्रम", story: "सफलता की कहानी (विवाह)", achiever: "प्रतिभा सम्मान" };
const LEVELS: Record<string, string> = { national: "राष्ट्रीय", state: "प्रदेश", district: "जिला एवं ग्रामीण", "youth-women": "युवा एवं महिला" };
const NOTES: Record<string, string> = {
  agreed: "नाम और फोटो दिखाने की सहमति लें, फिर सहमति वाला खाना चुनें।", saved: "सहेज लिया गया।", removed: "हटा दिया गया।", missing: "जरूरी जानकारी अधूरी है। * वाले खाने भरें।", photo: "फोटो नहीं खुली। JPG, PNG या WebP फोटो चुनें, 15 MB तक।",
  pdf: "केवल PDF फाइल चुनें, 20 MB तक।", phone: "मोबाइल नंबर सही नहीं है।", link: "लिंक https:// से शुरू होना चाहिए।", wrong: "मोबाइल नंबर या पासवर्ड गलत है।", wait: "बहुत बार कोशिश हुई। 10 मिनट बाद फिर करें।",
};
type Row = { id: string; ref: string; at: string; name: string; phone: string; place: string; handled: boolean };
type Message = Row & { reason: string; day: string | null; message: string };
type Application = Row & { education: string; skills: string; experience: string };
const AT = "to_char(created_at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at";

const F = ({ label, children }: { label: string; children: ReactNode }) => <label><span>{label}</span>{children}</label>;
const Photo = ({ now }: { now?: string | null }) => <F label={now ? "नई फोटो (पुरानी बदलने के लिए)" : "फोटो"}><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></F>;

function pageName(slug: string) {
  if (slug === "gotra-list") return "गोत्रों की सूची (हर पंक्ति में एक)";
  const [a, b] = slug.split("/"), s = SECTIONS.find((x) => x.slug === a);
  return b ? `${s?.label.hi}: ${s?.items.find((x) => x.slug === b)?.label.hi}` : s?.label.hi ?? slug;
}

function Inbox({ tab, row, head, children }: { tab: "messages" | "jobs"; row: Row; head: string; children: ReactNode }) {
  return (
    <li className={row.handled ? "handled" : ""}>
      <p className="meta">{row.at}, क्रमांक {row.ref}{row.handled && ", काम पूरा"}</p>
      <h2>{head}</h2>
      <p>{row.name}, {row.place}, <a href={`tel:${row.phone}`}>{row.phone}</a></p>
      {children}
      <div className="tools">
        <form action={toggleHandled}><input type="hidden" name="tab" value={tab} /><input type="hidden" name="id" value={row.id} /><button>{row.handled ? "फिर से खोलें" : "काम पूरा हुआ"}</button></form>
        <Remove tab={tab} id={row.id} name={`${row.name} (${row.ref})`} />
      </div>
    </li>
  );
}

async function Body({ tab, edit }: { tab: Tab; edit?: string }) {
  if (tab === "messages") {
    const { rows } = await db.query<Message>(`select id, ref, ${AT}, name, phone, place, handled, reason, to_char(event_date,'YYYY-MM-DD') as day, message from contact_message order by handled, id desc limit 300`);
    return rows.length ? <ul className="list">{rows.map((m) => <Inbox key={m.id} tab="messages" row={m} head={REASONS.find((r) => r.value === m.reason)?.label.hi ?? ""}>{m.day && <p>कार्यक्रम की तारीख: {showDay(m.day, "hi")}</p>}<p className="words">{m.message}</p></Inbox>)}</ul> : <p>अभी कोई संदेश नहीं है।</p>;
  }
  if (tab === "jobs") {
    const { rows } = await db.query<Application>(`select id, ref, ${AT}, name, phone, place, handled, education, skills, experience from application order by handled, id desc limit 300`);
    return rows.length ? <ul className="list">{rows.map((a) => <Inbox key={a.id} tab="jobs" row={a} head={a.name}><p>शिक्षा: {a.education}</p>{a.skills && <p>कौशल: {a.skills.split(",").map((s) => SKILLS.find((x) => x.value === s)?.label.hi).join(", ")}</p>}{a.experience && <p className="words">{a.experience}</p>}</Inbox>)}</ul> : <p>अभी कोई आवेदन नहीं है।</p>;
  }
  if (tab === "posts") {
    const list = await allPosts(), e: Partial<Post> = list.find((x) => x.id === edit) ?? {};
    return (
      <>
        <form action={savePost} className="aform" key={e.id ?? "new"}>
          <h2>{e.id ? "बदलें" : "नया जोड़ें"}</h2>
          {e.id && <input type="hidden" name="id" value={e.id} />}
          <F label="प्रकार *"><select name="kind" defaultValue={e.kind ?? "news"}>{Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>
          <F label="तारीख *"><input type="date" name="day" required defaultValue={e.day} /></F>
          <F label="शीर्षक, हिंदी *"><input name="title_hi" required maxLength={300} defaultValue={e.title_hi} /></F>
          <F label="शीर्षक, अंग्रेजी"><input name="title_en" maxLength={300} defaultValue={e.title_en} /></F>
          <F label="स्थान, हिंदी"><input name="place_hi" maxLength={300} defaultValue={e.place_hi} /></F>
          <F label="स्थान, अंग्रेजी"><input name="place_en" maxLength={300} defaultValue={e.place_en} /></F>
          <F label="पूरा विवरण, हिंदी"><textarea name="body_hi" rows={7} defaultValue={e.body_hi} /></F>
          <F label="पूरा विवरण, अंग्रेजी"><textarea name="body_en" rows={7} defaultValue={e.body_en} /></F>
          <F label="ऑनलाइन पंजीयन (केवल कार्यक्रम के लिए)"><select name="reg" defaultValue={e.reg ?? ""}><option value="">नहीं चाहिए</option><option value="pass">प्रवेश पास</option><option value="meet">परिचय सम्मेलन</option><option value="wedding">सामूहिक विवाह</option><option value="yatra">तीर्थ यात्रा</option></select></F>
          <F label="कुल जगह (सामूहिक विवाह में जोड़े; सीमा न हो तो खाली छोड़ें)"><input type="number" name="seats" min={1} max={1000000} defaultValue={e.seats ?? ""} /></F>
          <F label="पंजीयन की आखिरी तारीख (खाली हो तो कार्यक्रम के दिन तक)"><input type="date" name="reg_until" defaultValue={e.reg_until ?? ""} /></F>
          <F label="यात्रा का आखिरी दिन (केवल तीर्थ यात्रा)"><input type="date" name="day_to" defaultValue={e.day_to ?? ""} /></F>
          <F label="हर यात्री का किराया, रुपये (केवल तीर्थ यात्रा; 0 यानी निःशुल्क)"><input name="fare" inputMode="numeric" defaultValue={e.fare ?? 0} /></F>
          <Photo now={e.photo_id} />
          <label className="tick wide"><input type="checkbox" name="agreed" /> सफलता की कहानी या प्रतिभा सम्मान: जिनका नाम और फोटो है, उन्होंने (18 से छोटे हों तो अभिभावक ने) इसे दिखाने की सहमति दी है</label>
          <label className="tick"><input type="checkbox" name="published" defaultChecked={e.published ?? true} /> वेबसाइट पर दिखाएं</label>
          <p className="wide"><button className="btn">सहेजें</button>{e.id && <Link href="/admin?tab=posts">रद्द करें</Link>}</p>
        </form>
        <ul className="list">{list.map((x) => <li key={x.id}><p className="meta">{KINDS[x.kind]}, {showDay(x.day, "hi")}{x.reg && ", पंजीयन चालू"}{!x.published && ", वेबसाइट पर नहीं दिख रहा"}</p><h2>{x.title_hi}</h2><div className="tools"><Link href={`/admin?tab=posts&edit=${x.id}`}>बदलें</Link><Remove tab="posts" id={x.id} name={x.title_hi} /></div></li>)}</ul>
      </>
    );
  }
  if (tab === "people") {
    const list = await bearers(), e: Partial<Bearer> = list.find((x) => x.id === edit) ?? {};
    return (
      <>
        <form action={saveBearer} className="aform" key={e.id ?? "new"}>
          <h2>{e.id ? "बदलें" : "नया पदाधिकारी"}</h2>
          {e.id && <input type="hidden" name="id" value={e.id} />}
          <F label="समिति *"><select name="level" defaultValue={e.level ?? "national"}>{Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></F>
          <F label="क्रम (1 सबसे ऊपर)"><input type="number" name="sort" min={0} max={9999} defaultValue={e.sort ?? 1} /></F>
          <F label="नाम, हिंदी *"><input name="name_hi" required maxLength={300} defaultValue={e.name_hi} /></F>
          <F label="नाम, अंग्रेजी"><input name="name_en" maxLength={300} defaultValue={e.name_en} /></F>
          <F label="पद, हिंदी *"><input name="post_hi" required maxLength={300} defaultValue={e.post_hi} placeholder="जैसे: अध्यक्ष" /></F>
          <F label="पद, अंग्रेजी"><input name="post_en" maxLength={300} defaultValue={e.post_en} /></F>
          <F label="प्रदेश, जिला या प्रकोष्ठ, हिंदी"><input name="area_hi" maxLength={300} defaultValue={e.area_hi} /></F>
          <F label="प्रदेश, जिला या प्रकोष्ठ, अंग्रेजी"><input name="area_en" maxLength={300} defaultValue={e.area_en} /></F>
          <F label="मोबाइल (सबको दिखेगा; न दिखाना हो तो खाली छोड़ें)"><input name="phone" type="tel" maxLength={20} defaultValue={e.phone} /></F>
          <Photo now={e.photo_id} />
          <p className="wide"><button className="btn">सहेजें</button>{e.id && <Link href="/admin?tab=people">रद्द करें</Link>}</p>
        </form>
        <ul className="list">{list.map((x) => <li key={x.id}><p className="meta">{LEVELS[x.level]}{x.area_hi && `, ${x.area_hi}`}</p><h2>{x.name_hi}</h2><p>{x.post_hi}</p><div className="tools"><Link href={`/admin?tab=people&edit=${x.id}`}>बदलें</Link><Remove tab="people" id={x.id} name={x.name_hi} /></div></li>)}</ul>
      </>
    );
  }
  if (tab === "photos") {
    const list = await photos();
    return (
      <>
        <form action={addPhoto} className="aform">
          <h2>नई फोटो या वीडियो</h2>
          <F label="फोटो *"><input type="file" name="photo" required accept="image/jpeg,image/png,image/webp" /></F>
          <F label="वीडियो का लिंक, जैसे YouTube (वैकल्पिक)"><input name="link" type="url" maxLength={500} placeholder="https://" /></F>
          <F label="फोटो के बारे में, हिंदी"><input name="caption_hi" maxLength={300} /></F>
          <F label="फोटो के बारे में, अंग्रेजी"><input name="caption_en" maxLength={300} /></F>
          <p className="wide"><button className="btn">जोड़ें</button></p>
        </form>
        <ul className="shots">{list.map((x) => <li key={x.id}><img src={`/media/${x.id}`} alt="" loading="lazy" /><p>{x.caption_hi || "बिना नाम"}</p><Remove tab="photos" id={x.id} name={x.caption_hi || "फोटो"} /></li>)}</ul>
      </>
    );
  }
  if (tab === "docs") {
    const list = await docs();
    return (
      <>
        <form action={addDoc} className="aform">
          <h2>नई PDF</h2>
          <F label="प्रकार *"><select name="kind"><option value="bye-laws">संविधान, नियमावली या प्रमाण पत्र</option><option value="magazine">ई-पत्रिका</option><option value="audit">आय-व्यय या ऑडिट रिपोर्ट</option></select></F>
          <F label="PDF फाइल *"><input type="file" name="file" required accept="application/pdf" /></F>
          <F label="नाम, हिंदी *"><input name="title_hi" required maxLength={300} /></F>
          <F label="नाम, अंग्रेजी"><input name="title_en" maxLength={300} /></F>
          <p className="wide"><button className="btn">जोड़ें</button></p>
        </form>
        <ul className="list">{list.map((x) => <li key={x.id}><p className="meta">{x.kind === "magazine" ? "ई-पत्रिका" : x.kind === "audit" ? "ऑडिट रिपोर्ट" : "संविधान और नियम"}</p><h2>{x.title_hi}</h2><div className="tools"><a href={`/files/${x.id}`}>खोलें</a><Remove tab="docs" id={x.id} name={x.title_hi} /></div></li>)}</ul>
      </>
    );
  }
  const saved = (await db.query<{ slug: string; hi: string; en: string }>("select slug, hi, en from page_text")).rows;
  const slugs = [...Object.keys(PAGES), "gotra-list"];
  if (edit && slugs.includes(edit)) {
    const now = saved.find((x) => x.slug === edit) ?? PAGES[edit] ?? { hi: "", en: "" };
    return (
      <form action={savePage} className="aform" key={edit}>
        <h2>{pageName(edit)}</h2>
        <input type="hidden" name="slug" value={edit} />
        {edit !== "gotra-list" && <p className="wide">नया शीर्षक ## से शुरू करें, सूची की पंक्ति - से। सहेजने पर &quot;प्रारूप&quot; की सूचना हट जाएगी, इसलिए समिति की स्वीकृति के बाद ही सहेजें।</p>}
        <F label="हिंदी *"><textarea name="hi" rows={22} required defaultValue={now.hi} /></F>
        <F label="अंग्रेजी"><textarea name="en" rows={22} defaultValue={now.en} /></F>
        <p className="wide"><button className="btn">सहेजें</button><Link href="/admin?tab=pages">रद्द करें</Link></p>
      </form>
    );
  }
  return <ul className="list tight">{slugs.map((s) => <li key={s}><Link href={`/admin?tab=pages&edit=${encodeURIComponent(s)}`}>{pageName(s)}</Link><span>{saved.some((x) => x.slug === s) ? "समिति का लेख" : s === "gotra-list" ? "खाली" : "प्रारूप"}</span></li>)}</ul>;
}

export default async function Admin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const one = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const raw = one("note") ?? "", note = Object.hasOwn(NOTES, raw) ? NOTES[raw] : "";
  const good = raw === "saved" || raw === "removed";

  const who = await staff();
  if (who && who.role !== "super") redirect("/admin/families");
  if (!who)
    return (
      <main className="login">
        <h1>{NAME.hi}</h1>
        <form action={login} className="aform">
          {note && <p className="note bad wide" role="alert">{note}</p>}
          <F label="मोबाइल नंबर (मुख्य एडमिन इसे खाली छोड़ें)"><input type="tel" name="phone" autoComplete="username" maxLength={20} /></F>
          <F label="पासवर्ड"><input type="password" name="password" required autoComplete="current-password" /></F>
          <p className="wide"><button className="btn">लॉगिन करें</button></p>
        </form>
      </main>
    );

  const { rows: [b] } = await db.query("select to_char(max(at) at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, coalesce(max(at) > now() - interval '36 hours', false) as fresh from backup_log");
  const want = one("tab") ?? "", tab: Tab = Object.hasOwn(TABS, want) ? (want as Tab) : "messages";
  return (
    <>
      <Bar who={who} now={tab} />
      <main className="abody">
        <h1>{TABS[tab]}</h1>
        {note && <p className={good ? "note" : "note bad"} role="status">{note}</p>}
        {!b.fresh && <p className="note bad" role="alert">{b.at ? `आखिरी बैकअप ${b.at} पर बना था। उसके बाद नहीं बना।` : "अभी तक कोई बैकअप नहीं बना।"} वेबसाइट संभालने वाले को बताएं।</p>}
        <Body tab={tab} edit={one("edit")} />
        {b.fresh && <p className="hint">आखिरी बैकअप: {b.at}</p>}
      </main>
    </>
  );
}
