import "./home.css";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchMask } from "@/components/Arch";
import Posts from "@/components/Posts";
import { ADDRESS, isLang, NAME, PEOPLE, PHONE, SANTS, STAGES } from "@/lib/content";
import { liveCounts } from "@/lib/report";
import { news, upcoming } from "@/lib/store";

export const dynamic = "force-dynamic"; // shows the latest news and events

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const [soon, latest, n] = await Promise.all([upcoming(3), news(3), liveCounts()]);

  return (
    <div className="home">
      <ArchMask />
      <section className="opening">
        <div className="photo"><Image src="/photos/sanctum-hero.jpg" alt={t("फूलों और झूमरों से सजे गर्भगृह में गुरु रविदास जी की प्रतिमा", "Statue of Guru Ravidas Ji in a sanctum decorated with flowers and chandeliers")} fill preload sizes="(max-width:800px) 130vw, 100vw" /></div>
        <h1>{NAME[lang]}</h1>
        <p className="say">{t("सागर, मध्य प्रदेश से समाज के हर परिवार को एक जगह जोड़ने की पहल।", "Bringing every family of our community together, from Sagar, Madhya Pradesh.")}</p>
        <p className="acts">
          <Link className="btn" href={`/${lang}/register/family`}>{t("परिवार का पंजीयन", "Register your family")}</Link>
          <Link className="btn line" href={`/${lang}/donate`}>{t("सहयोग करें", "Support us")}</Link>
          <Link className="plain" href={`/${lang}/about`}>{t("समिति को जानें", "About the samiti")}</Link>
        </p>
        <p className="where">{t("गुरु रविदास मंदिर, सीर गोवर्धनपुर, वाराणसी", "Guru Ravidas Temple, Seer Goverdhanpur, Varanasi")}</p>
      </section>

      <section className="shabd">
        <blockquote lang="hi" className="rise">बेगम पुरा सहर को नाउ ॥<br />दूखु अंदोहु नही तिहि ठाउ ॥</blockquote>
        <div className="rise">
          <p>{t("उस नगर का नाम बेगमपुरा है, जहां न कोई दुख है, न कोई चिंता।", "The city is called Begampura, a place with no sorrow and no worry.")}</p>
          <p className="src">{t("गुरु रविदास जी की वाणी, राग गउड़ी", "From the bani of Guru Ravidas Ji, Raag Gauri")}</p>
        </div>
      </section>

      <section className="guides">
        <h2 className="rise">{t("जिनके दिखाए मार्ग पर हम चलते हैं", "Those whose path we follow")}</h2>
        <ul className="row">
          {PEOPLE.map((p) => {
            const card = (
              <>
                <div className={p.photo === "ravidas" ? "arch halo" : "arch"}><div>
                  <Image src={`/photos/${p.photo}.jpg`} alt="" fill sizes="(max-width:800px) 70vw, 24vw" style={{ objectPosition: p.pos }} />
                </div></div>
                <p>{p.name[lang]}</p>
              </>
            );
            return <li key={p.photo} className={p.href ? "" : "soon"}>{p.href ? <Link href={`/${lang}/mahapurush/${p.href}`}>{card}</Link> : card}</li>;
          })}
        </ul>
        <ul className="names">{SANTS.map((s) => <li key={s.en}>{s[lang]}</li>)}</ul>
        <Link className="more" href={`/${lang}/mahapurush`}>{t("हमारे महापुरुष", "Our great souls")}</Link>
      </section>

      <section className="count light">
        <h2 className="rise">{t("हर परिवार की गिनती, हर परिवार का साथ", "Every family counted, every family supported")}</h2>
        <p>{t("समिति समाज की डिजिटल जनगणना कर रही है। दूसरे शहर या विदेश में रहने वाले सदस्यों का विवरण भी मूल परिवार के साथ जुड़ेगा।", "The samiti is carrying out a digital census of the community. Members living in other cities or abroad are recorded with their family too.")}</p>
        {n && <dl className="tally">{([[n.families, t("सत्यापित परिवार", n.families === 1 ? "verified family" : "verified families")], [n.members, t("सदस्य", n.members === 1 ? "member" : "members")], [n.districts, t("जिले", n.districts === 1 ? "district" : "districts")], [n.temples, t("मंदिर और कार्यालय", "temples and offices")], [n.matches, t("वैवाहिक प्रोफाइल", n.matches === 1 ? "matrimonial profile" : "matrimonial profiles")]] as [number, string][]).filter(([x]) => x > 0).map(([x, l]) => <div key={l}><dd>{x.toLocaleString("en-IN")}</dd><dt>{l}</dt></div>)}</dl>}
        <ol>
          <li><h3>{t("परिवार का विवरण भरें", "Fill in your family's details")}</h3><p>{t("ऑनलाइन, या अपने वार्ड अथवा ग्राम प्रभारी की मदद से।", "Online, or with help from your ward or village in-charge.")}</p></li>
          <li><h3>{t("स्थानीय समिति जांच करेगी", "Your local committee checks them")}</h3><p>{t("जिलाध्यक्ष की अनुशंसा के बाद ही प्रोफाइल चालू होगी।", "A profile goes live only after the district president recommends it.")}</p></li>
          <li><h3>{t("जानकारी सुरक्षित रहेगी", "Your information stays protected")}</h3><p>{t("मोबाइल नंबर केवल सत्यापित सदस्यों को दिखेगा।", "Mobile numbers are shown only to verified members.")}</p></li>
        </ol>
<p className="note"><Link href={`/${lang}/register/family`}>{t("परिवार का पंजीयन करें", "Register your family")}</Link>. {t("मदद के लिए फोन करें:", "For help, call:")} <a href={`tel:+91${PHONE}`}>{PHONE}</a></p>
      </section>

      <section className="life">
        <h2 className="rise">{t("जन्म से अंतिम यात्रा तक, समाज साथ है", "From birth to the last journey, together")}</h2>
        <div className="sky">
          {/* The sun's path: across on a wide screen, down the page on a phone. The suns sit on the same curve in home.css. */}
          <svg className="across" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 100Q400 -100 750 100" /></svg>
          <svg className="down" viewBox="0 0 100 800" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50Q200 400 0 750" /></svg>
          <ol>{STAGES.map((s) => <li key={s.name.en}><i aria-hidden="true" /><div><h3>{s.name[lang]}</h3><p>{s.body[lang]}</p></div></li>)}</ol>
        </div>
        <Link className="more" href={`/${lang}/guru-ghar/sanskar`}>{t("सभी सेवाओं की जानकारी", "See all the services")}</Link>
      </section>

      {(soon.length > 0 || latest.length > 0) && (
        <section className="fresh light">
          {soon.length > 0 && <><h2>{t("आगामी कार्यक्रम", "Upcoming events")}</h2><Posts lang={lang} list={soon} /><Link className="more" href={`/${lang}/events/calendar`}>{t("सभी कार्यक्रम", "All events")}</Link></>}
          {latest.length > 0 && <><h2>{t("समाचार", "News")}</h2><Posts lang={lang} list={latest} /><Link className="more" href={`/${lang}/events/news`}>{t("सभी समाचार", "All news")}</Link></>}
        </section>
      )}

      <section className="work">
        <div>
          <h2>{t("कंप्यूटर ऑपरेटर चाहिए", "Computer operators needed")}</h2>
          <p>{t("पूरे देश में समिति के हर कार्यालय के लिए दो कंप्यूटर ऑपरेटर।", "Two operators for each of the samiti's offices across India.")}</p>
        </div>
        <Link className="btn" href={`/${lang}/services/jobs`}>{t("भर्ती की जानकारी", "Recruitment details")}</Link>
      </section>

      <section className="call light">
        <div>
          <h2>{t("गुरु रविदास धाम, सागर", "Guru Ravidas Dham, Sagar")}</h2>
          <a className="num" href={`tel:+91${PHONE}`}>{PHONE}</a>
        </div>
        <div>
          <address>{ADDRESS[lang]}</address>
          <p><Link href={`/${lang}/contact/programme`}>{t("सत्संग, दरबार या कार्यक्रम के लिए संपर्क", "Contact us about a satsang, darbar or programme")}</Link></p>
          <p><Link href={`/${lang}/contact/complaint`}>{t("शिकायत दर्ज करें", "Make a complaint")}</Link></p>
        </div>
      </section>
    </div>
  );
}
