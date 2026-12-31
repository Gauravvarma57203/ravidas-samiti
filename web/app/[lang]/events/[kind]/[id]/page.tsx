import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { registerEvent } from "../../actions";
import Doc from "@/components/Doc";
import { PLACE } from "@/components/Posts";
import SmartForm from "@/components/SmartForm";
import { isLang, SECTIONS, type Lang } from "@/lib/content";
import { eventById, left } from "@/lib/events";
import { REGS } from "@/lib/forms";
import { rupees } from "@/lib/rupees";
import { daySpan, pick, POST, rows, showDay, type Post } from "@/lib/store";

type Props = { params: Promise<{ lang: string; kind: string; id: string }> };
export const dynamic = "force-dynamic";

async function find(params: Props["params"]) {
  const { lang, kind, id } = await params, type = (Object.keys(PLACE) as Post["kind"][]).find((k) => PLACE[k][0] === kind);
  if (!isLang(lang) || !type || !/^\d{1,15}$/.test(id)) return null;
  const [post] = await rows<Post>(`select ${POST} from post where id = $1 and kind = $2 and published`, [id, type]);
  return post ? { lang, post } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await find(params);
  return r ? { title: pick(r.post, "title", r.lang) } : {};
}

async function Register({ id, lang }: { id: string; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), e = await eventById(id);
  if (!e) return null;
  const form = REGS[e.reg], n = left(e), wed = e.reg === "wedding";
  if (!e.open || n === 0) return <section className="part"><h2>{form.title[lang]}</h2><div><p>{e.open ? t("सभी जगह भर चुकी हैं।", "All places are taken.") : t("पंजीयन बंद हो चुका है।", "Registration has closed.")}</p></div></section>;
  return (
    <>
      <div className="regnote"><h2 id="register">{form.title[lang]}</h2><p>{form.hint[lang]}</p>{e.reg === "yatra" && <p>{e.fare ? t(`किराया ${rupees(e.fare)} हर यात्री`, `Fare ${rupees(e.fare)} for each traveller`) : t("यह यात्रा निःशुल्क है।", "This journey is free.")}</p>}<p>{t("आखिरी तारीख:", "Last date:")} {showDay(e.until < e.day ? e.until : e.day, lang)}{n !== null && <>. {wed ? t(`${n} जोड़ों की जगह बाकी है`, `Places left for ${n} ${n === 1 ? "couple" : "couples"}`) : t(`${n} जगह बाकी हैं`, `${n} ${n === 1 ? "place" : "places"} left`)}</>}</p></div>
      <SmartForm lang={lang} parts={form.parts} start={e.reg === "wedding" ? {} : { people: "1" }} act={registerEvent.bind(null, lang, e.id)} button={form.button[lang]} trap />
    </>
  );
}

export default async function Page({ params }: Props) {
  const r = await find(params);
  if (!r) notFound();
  const { lang, post } = r, [, home] = PLACE[post.kind], [a, b] = home.split("/");
  return (
    <article className="inner">
      <div className="ihead">
        <Link href={`/${lang}/${home}`}>{SECTIONS.find((s) => s.slug === a)!.items.find((i) => i.slug === b)!.label[lang]}</Link>
        <h1>{pick(post, "title", lang)}</h1>
        <p>{daySpan(post.day, post.day_to, lang)}{post.place_hi && `, ${pick(post, "place", lang)}`}</p>
      </div>
      {post.photo_id && <div className="lead"><Image src={`/media/${post.photo_id}`} alt="" fill sizes="100vw" /></div>}
      <Doc text={pick(post, "body", lang)} />
      {post.kind === "event" && post.reg && <Register id={post.id} lang={lang} />}
    </article>
  );
}
