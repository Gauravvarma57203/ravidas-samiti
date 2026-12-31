import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import ApplyForm from "@/components/ApplyForm";
import Doc from "@/components/Doc";
import GotraSearch from "@/components/GotraSearch";
import Posts from "@/components/Posts";
import { Donate, Halls, RateCard } from "@/components/Giving";
import { jobs } from "@/lib/listings";
import { nameOf } from "@/lib/census";
import { LISTINGS } from "@/lib/forms";
import { TempleList } from "@/components/TempleView";
import { isLang, SECTIONS, TEMPLES, type Lang } from "@/lib/content";
import { bearers, docs, honours, journeys, news, pageText, past, photos, pick, showDay, upcoming, type Bearer } from "@/lib/store";

import { publicTemples } from "@/lib/temple";

type Props = { params: Promise<{ lang: string; slug: string[] }> };

export const dynamic = "force-dynamic"; // the samiti edits this content

async function find(params: Props["params"]) {
  const { lang, slug } = await params;
  const section = SECTIONS.find((s) => s.slug === slug[0]);
  const item = section?.items.find((x) => x.slug === slug[1]);
  if (!isLang(lang) || !section || slug.length > 2 || (slug[1] && !item)) return null;
  return { lang, section, item };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await find(params);
  return r ? { title: (r.item ?? r.section).label[r.lang] } : {};
}

const Soon = ({ children }: { children: ReactNode }) => <section className="part"><div className="soon"><p>{children}</p></div></section>;

function People({ lang, list }: { lang: Lang; list: Bearer[] }) {
  const areas = [...new Set(list.map((b) => b.area_hi))];
  return areas.map((area) => {
    const group = list.filter((b) => b.area_hi === area);
    return (
      <section className="part" key={area}>
        {area && <h2>{pick(group[0], "area", lang)}</h2>}
        <ul className="people">
          {group.map((b) => (
            <li key={b.id}>
              {b.photo_id && <div className="face"><Image src={`/media/${b.photo_id}`} alt="" fill sizes="120px" /></div>}
              <div><h3>{pick(b, "name", lang)}</h3><p>{pick(b, "post", lang)}</p>{b.phone && <a href={`tel:${b.phone}`}>{b.phone}</a>}</div>
            </li>
          ))}
        </ul>
      </section>
    );
  });
}

async function extra(key: string, lang: Lang): Promise<ReactNode> {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const [section, item] = key.split("/");

  if (section === "organization" && item) {
    const list = await bearers(item);
    return list.length ? <People lang={lang} list={list} /> : <Soon>{t("पदाधिकारियों के नाम समिति से मिलते ही यहां जुड़ेंगे।", "The names of office-bearers will be added here as soon as the samiti provides them.")}</Soon>;
  }
  if (key === "guru-ghar/temples" || key === "guru-ghar/offices") {
    const list = await publicTemples(item === "offices" ? ["office"] : ["temple", "guru-ghar"]);
    return list.length ? <TempleList lang={lang} list={list} title={item === "offices" ? t("पंजीकृत कार्यालय", "Registered offices") : t("पंजीकृत मंदिर और गुरु घर", "Registered temples and Guru Ghars")} /> : null;
  }
  if (key === "events/calendar") {
    const [next, old] = await Promise.all([upcoming(), past()]);
    return (
      <>
        {next.length ? <Posts lang={lang} list={next} /> : <Soon>{t("अभी कोई आगामी कार्यक्रम नहीं है।", "There are no upcoming events right now.")}</Soon>}
        {old.length > 0 && <><h2 className="mid">{t("हो चुके कार्यक्रम", "Past events")}</h2><Posts lang={lang} list={old} /></>}
      </>
    );
  }
  if (key === "events/yatra") {
    const list = await journeys();
    return list.length ? <><h2 className="mid">{t("अगली यात्राएं", "Next journeys")}</h2><Posts lang={lang} list={list} /></> : <Soon>{t("अगली यात्रा की तारीख तय होते ही यहां पंजीयन खुलेगा।", "Registration will open here once the next journey is fixed.")}</Soon>;
  }
  if (key === "market/join") return <section className="part"><h2>{t("आवेदन करें", "Apply")}</h2><div><p>{t("आवेदन सत्यापित परिवार अपने लॉगिन से भेजते हैं। GST या गुमास्ता का प्रमाण पत्र, और किराना, कैटरिंग या वाहन के लिए लाइसेंस की फोटो या PDF तैयार रखें।", "Verified families apply from their own login. Keep a photo or PDF of your GST or Gumasta certificate ready, and of the licence for groceries, catering or vehicles.")}</p><p className="choose"><Link className="btn" href={`/${lang}/member/listings/partner`}>{t("पार्टनर बनने का आवेदन करें", "Apply to become a partner")}</Link></p><p>{t("आप समाज के सदस्य नहीं हैं पर नियम मानने को तैयार हैं, तो", "If you are not a member of the community but accept the rules,")} <Link href={`/${lang}/contact`}>{t("समिति से संपर्क करें", "contact the samiti")}</Link>{t("।", ".")}</p></div></section>;
  if (key === "events/news") {
    const list = await news();
    return list.length ? <Posts lang={lang} list={list} /> : <Soon>{t("अभी कोई समाचार नहीं है।", "There is no news yet.")}</Soon>;
  }
  if (key === "events/gallery") {
    const list = await photos();
    if (!list.length) return <Soon>{t("कार्यक्रमों के फोटो और वीडियो यहां जुड़ेंगे।", "Photos and videos of events will be added here.")}</Soon>;
    return (
      <ul className="gallery">
        {list.map((p) => {
          const img = <><Image src={`/media/${p.id}`} alt={pick(p, "caption", lang)} width={p.width} height={p.height} sizes="(max-width:800px) 90vw, 45vw" />{(p.caption_hi || p.link) && <figcaption>{pick(p, "caption", lang)}{p.link && <span> {t("वीडियो देखें", "Watch the video")}</span>}</figcaption>}</>;
          return <li key={p.id}><figure>{p.link ? <a href={p.link}>{img}</a> : img}</figure></li>;
        })}
      </ul>
    );
  }
  if (key === "about") return (
    <section className="part"><h2>{t("आपका स्वागत है", "You are welcome")}</h2><div className="welcome">
      <div className="arch"><div><Image src="/photos/sevak.jpg" alt={t("समिति की ओर से हाथ जोड़कर अभिवादन", "A greeting with folded hands from the samiti")} fill sizes="260px" style={{ objectPosition: "50% 0" }} /></div></div>
      <div><p>{t("समिति के कार्यालय, गुरु रविदास धाम, सागर में हर परिवार का स्वागत है। अपनी बात कहने, जुड़ने या मदद मांगने के लिए आइए।", "Every family is welcome at the samiti's office, Guru Ravidas Dham, Sagar. Come to talk to us, to join, or to ask for help.")}</p><p><Link href={`/${lang}/contact`}>{t("पता और फोन नंबर", "Address and phone number")}</Link></p></div>
    </div></section>
  );
  if (key === "donate") return <Donate lang={lang} />;
  if (key === "guru-ghar/sanskar") return <RateCard lang={lang} />;
  if (key === "guru-ghar/properties") return <Halls lang={lang} />;
  if (key === "events/magazine" || key === "about/bye-laws" || key === "donate/audit") {
    const list = await docs(item);
    if (!list.length) return item === "magazine" ? <Soon>{t("ई-पत्रिका के अंक यहां जुड़ेंगे।", "Issues of the e-magazine will be added here.")}</Soon> : item === "audit" ? <Soon>{t("जांची हुई वार्षिक रिपोर्ट यहां जुड़ेंगी।", "Audited yearly reports will be added here.")}</Soon> : null;
    return <ul className="posts">{list.map((d) => <li key={d.id}><a href={`/files/${d.id}`}><span className="kind">PDF</span><div><h2>{pick(d, "title", lang)}</h2><p>{(d.size / 1048576).toFixed(1)} MB</p></div></a></li>)}</ul>;
  }
  if (key === "about/gotra") {
    const saved = await pageText("gotra-list");
    const list = (saved?.text[lang] ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
    return list.length ? <GotraSearch lang={lang} list={list} /> : <Soon>{t("गोत्रों की सूची और खोज समिति से नाम मिलते ही यहां शुरू होगी।", "The list of gotras and the search will open here once the samiti provides the names.")}</Soon>;
  }
  const Go = ({ to, children }: { to: string; children: ReactNode }) => <Link className="btn" href={`/${lang}/member/${to}`}>{children}</Link>;
  if (key === "services/jobs") {
    const list = await jobs(), types = LISTINGS.job.parts[0].fields.find((f) => f.key === "type")!.options!;
    return (
      <>
        <section className="part"><h2>{t("समिति में आवेदन करें", "Apply to the samiti")}</h2><ApplyForm lang={lang} /></section>
        <section className="part"><h2>{t("सदस्यों की ओर से नौकरियां", "Jobs from members")}</h2>{list.length ? <ul className="kin">{list.map((j) => <li key={j.id}><h3><Link href={`/${lang}/services/jobs/${j.id}`}>{j.data.title}</Link></h3><p>{j.data.company}, {j.data.place}</p><p>{nameOf(types, j.data.type, lang)}. {j.data.salary}. {t("आखिरी तारीख", "Apply by")} {showDay(j.data.until, lang)}</p></li>)}</ul> : <div><p>{t("अभी कोई नौकरी उपलब्ध नहीं है।", "There are no jobs listed right now.")}</p></div>}</section>
        <section className="part"><h2>{t("क्या आपको लोग चाहिए?", "Are you hiring?")}</h2><div><p>{t("सत्यापित सदस्य अपनी दुकान या संस्था की नौकरी यहां निःशुल्क डाल सकते हैं। समिति की जांच के बाद वह सबको दिखेगी।", "Verified members can post jobs at their shop or firm free of charge. They appear after the samiti checks them.")}</p><p><Go to="listings/job">{t("नौकरी की सूचना डालें", "Post a job")}</Go></p></div></section>
      </>
    );
  }
  if (key === "services/matrimonial") return <section className="part"><h2>{t("शुरू करें", "Get started")}</h2><div><p className="choose"><Go to="listings/match">{t("प्रोफाइल बनाएं", "Create a profile")}</Go><Link className="btn line ink" href={`/${lang}/member/matches`}>{t("वर या वधू खोजें", "Find a bride or groom")}</Link></p><p className="pages"><Link href={`/${lang}/member/interests`}>{t("आए हुए प्रस्ताव", "Interests received")}</Link><Link href={`/${lang}/services/stories`}>{t("सफलता की कहानियां", "Success stories")}</Link><Link href={`/${lang}/events/calendar`}>{t("परिचय सम्मेलन और सामूहिक विवाह", "Introduction meets and mass weddings")}</Link></p></div></section>;
  if (key === "services/scholarships") return <section className="part"><h2>{t("समिति से मदद", "Help from the samiti")}</h2><div><p>{t("सत्यापित परिवार अपने विद्यार्थी के लिए समिति की छात्रवृत्ति का आवेदन यहां से भेज सकते हैं। अंकसूची की फोटो या PDF तैयार रखें।", "Verified families can apply here for a samiti scholarship for their student. Keep a photo or PDF of the mark sheet ready.")}</p><p><Go to="listings/scholarship">{t("छात्रवृत्ति के लिए आवेदन करें", "Apply for a scholarship")}</Go></p><p><Link href={`/${lang}/services/achievers`}>{t("प्रतिभा सम्मान सूची देखें", "See the achievers")}</Link></p></div></section>;
  if (key === "services/stories" || key === "services/achievers") {
    const story = item === "stories", list = await honours(story ? "story" : "achiever");
    return list.length ? <Posts lang={lang} list={list} /> : <Soon>{story ? t("समिति के माध्यम से जुड़े परिवारों की कहानियां उनकी सहमति से यहां आएंगी।", "Stories of families who met through the samiti will appear here, with their consent.") : t("बोर्ड परीक्षा, प्रतियोगी परीक्षा और खेलों में आगे रहने वाले विद्यार्थियों के नाम यहां आएंगे।", "Students who do well in board exams, competitive exams and sports will be named here.")}</Soon>;
  }
  return null;
}

export default async function Page({ params }: Props) {
  const r = await find(params);
  if (!r) notFound();
  const { lang, section, item } = r;
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const key = item ? `${section.slug}/${item.slug}` : section.slug;
  const page = await pageText(key);
  const more = await extra(key, lang), formFirst = ["donate", "guru-ghar/sanskar", "guru-ghar/properties", "events/yatra"].includes(key);
  const showTemples = key === "guru-ghar" || key === "guru-ghar/temples";
  return (
    <div className="inner">
      <div className="ihead">
        {item && <Link href={`/${lang}/${section.slug}`}>{section.label[lang]}</Link>}
        <h1>{(item ?? section).label[lang]}</h1>
      </div>
      {showTemples && (
        <div className="temples">
          {TEMPLES.map((x) => (
            <figure key={x.photo}>
              <div><Image src={`/photos/${x.photo}.jpg`} alt={x.name[lang]} fill loading="eager" sizes="(max-width:800px) 100vw, 60vw" /></div>
              <figcaption>{x.name[lang]}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {formFirst && more}
      {page && <Doc text={page.text[lang]} />}
      {!formFirst && more}
      {!item && section.items.length > 0 && (
        <ul className="index">{section.items.map((x) => <li key={x.slug}><Link href={`/${lang}/${section.slug}/${x.slug}`}>{x.label[lang]}</Link></li>)}</ul>
      )}
      {page?.draft && <p className="draft"><strong>{t("प्रारूप:", "Draft:")}</strong> {t("यह लेख समिति की स्वीकृति के लिए है।", "this text is awaiting the samiti's approval.")}</p>}
    </div>
  );
}
