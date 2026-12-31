import Link from "next/link";
import type { ReactNode } from "react";
import OrderForm from "./OrderForm";
import { access } from "@/lib/directory";
import { CATS, saving, type Good } from "@/lib/cats";
import type { Lang } from "@/lib/content";
import { familyById } from "@/lib/family";
import type { Item, Partner } from "@/lib/partners";
import { rupees } from "@/lib/rupees";

export const MARKET = { hi: "सहकारी बाजार", en: "Community market" };
export function Stars({ lang, score, votes }: { lang: Lang; score: number; votes: number }) {
  if (!votes) return <p className="hint">{lang === "hi" ? "अभी किसी ने रेटिंग नहीं दी" : "No ratings yet"}</p>;
  return <p className="stars"><span aria-hidden="true">★</span> <strong>{score.toLocaleString("en-IN", { minimumFractionDigits: 1 })}</strong> {lang === "hi" ? `(${votes} परिवारों की रेटिंग)` : `(${votes} ${votes === 1 ? "rating" : "ratings"})`}</p>;
}
export const Badge = ({ lang }: { lang: Lang }) => <p className="badge"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0l2.6 2.2 3.4-.3.9 3.3 2.8 1.9-1.2 3.2 1.2 3.2-2.8 1.9-.9 3.3-3.4-.3L10 20.6l-2.6-2.2-3.4.3-.9-3.3L.3 13.5l1.2-3.2L.3 7.1l2.8-1.9.9-3.3 3.4.3z" fill="currentColor" transform="scale(.96)" /><path d="M5.8 10l2.7 2.8 5-5.4" fill="none" stroke="#171c57" strokeWidth="2" /></svg>{lang === "hi" ? "सत्यापित पार्टनर" : "Verified partner"}</p>;
export const good = (i: Item, lang: Lang): Good => ({ id: i.id, name: (lang === "en" && i.name_en) || i.name_hi, unit: i.unit, price: i.price, market: i.market, photo: i.photo_id });
export const Less = ({ lang, market, price }: { lang: Lang; market: number; price: number }) => <p className="price"><strong>{rupees(price)}</strong> <s>{rupees(market)}</s> <span>{lang === "hi" ? `${saving(market, price)}% कम` : `${saving(market, price)}% less`}</span></p>;
export function PartnerList({ lang, list }: { lang: Lang; list: Partner[] }) {
  return <ul className="firms">{list.map((p) => <li key={p.id}><Badge lang={lang} /><h3><Link href={`/${lang}/market/partners/${p.id}`}>{p.data.name}</Link></h3><p>{CATS[p.data.cat as "tent"]?.label[lang]}, {p.data.city}</p><Stars lang={lang} score={p.score} votes={p.votes} /></li>)}</ul>;
}
export const Shut = ({ lang }: { lang: Lang }) => <section className="part"><div className="soon"><p>{lang === "hi" ? "समिति पार्टनर और दरें पक्की कर रही है। बाजार जल्द खुलेगा।" : "The samiti is finalising partners and rates. The market will open soon."}</p></div><div><p><Link className="btn" href={`/${lang}/market/join`}>{lang === "hi" ? "पार्टनर बनें" : "Become a partner"}</Link></p></div></section>;

// The order form for a verified family, or the way to become one.
export async function Ask({ lang, id, goods, pack }: { lang: Lang; id: string; goods?: Good[]; pack?: Parameters<typeof OrderForm>[0]["pack"] }): Promise<ReactNode> {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access();
  if (typeof who === "string") return <section className="part"><h2>{t("ऑर्डर कैसे दें?", "How to order")}</h2><div><p>{t("ऑर्डर समिति के सत्यापित परिवार भेज सकते हैं। पार्टनर आपको फोन करके समय पक्का करेगा और आप पैसा सीधे उसे देंगे।", "Verified families of the samiti can send an order. The partner calls you to fix the time, and you pay the partner directly.")}</p>
    {who === "out" ? <p className="choose"><Link className="btn" href={`/${lang}/member`}>{t("लॉगिन करें", "Log in")}</Link><Link className="btn line ink" href={`/${lang}/register/family`}>{t("परिवार का पंजीयन करें", "Register your family")}</Link></p> : <p>{t("आपके परिवार का सत्यापन बाकी है।", "Your family is not verified yet.")} <Link href={`/${lang}/member`}>{t("स्थिति देखें", "See the status")}</Link></p>}</div></section>;
  const f = await familyById(who.id);
  return <OrderForm lang={lang} id={id} goods={goods} pack={pack} start={{ name: f?.members[0]?.name ?? "", phone: f?.phone ?? "", city: f?.city ?? "", address: pack ? "" : f?.address ?? "" }} />;
}
