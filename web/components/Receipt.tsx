import Emblem from "./Emblem";
import { ADDRESS, NAME, PHONE, type Lang } from "@/lib/content";
import type { Payment, Refund } from "@/lib/pay";
import { qrPath } from "@/lib/qr";
import { howText, inWords, PURPOSES, receiptName, rupees } from "@/lib/rupees";
import type { Setting } from "@/lib/setting";
import { showDay } from "@/lib/store";

// One sheet for every kind of payment. Practice receipts are marked across the page so nobody can mistake them.
export default async function Receipt({ p, back, s, lang }: { p: Payment; back: Refund[]; s: Setting; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), qr = await qrPath(`/${lang}/pay/${p.token}`), tax = p.purpose === "donation" && !p.test && s.tax;
  const words = inWords(p.amount, lang), returned = back.filter((r) => r.status !== "failed");
  return (
    <article className={p.test ? "receipt test" : "receipt"}>
      {p.test && <p className="stamp">{t("अभ्यास की रसीद। कोई पैसा नहीं दिया गया।", "Practice receipt. No money was paid.")}</p>}
      <header><Emblem /><div><h2>{NAME[lang]}</h2><p>{ADDRESS[lang]}</p><p>{t("फोन", "Phone")} {PHONE}{s.pan && <>. {t("पैन", "PAN")} {s.pan}</>}</p></div></header>
      <div className="rhead"><h3>{p.purpose === "donation" ? t("दान की रसीद", "Donation receipt") : t("भुगतान की रसीद", "Payment receipt")}</h3><dl><div><dt>{t("रसीद क्रमांक", "Receipt number")}</dt><dd>{receiptName(p)}</dd></div><div><dt>{t("तारीख", "Date")}</dt><dd>{showDay(p.paid!, lang)}</dd></div></dl></div>
      <dl className="rwho"><div><dt>{t("प्राप्त हुआ", "Received from")}</dt><dd><strong>{p.name}</strong>{p.place && `, ${p.place}`}</dd></div>{p.pan && <div><dt>{t("पैन", "PAN")}</dt><dd>{p.pan}</dd></div>}<div><dt>{t("भुगतान का तरीका", "Paid by")}</dt><dd>{howText(p.how, p.method, lang)}</dd></div>{(p.reference || p.gateway_id) && <div><dt>{t("लेनदेन क्रमांक", "Transaction number")}</dt><dd className="any">{p.reference || p.gateway_id}</dd></div>}</dl>
      <table><thead><tr><th scope="col">{t("विवरण", "Details")}</th><th scope="col">{t("राशि", "Amount")}</th></tr></thead><tbody>{p.lines.map((x, i) => <tr key={i}><td>{x[lang]}</td><td>{rupees(x.amount)}</td></tr>)}</tbody><tfoot><tr><th scope="row">{t("कुल", "Total")}</th><td>{rupees(p.amount)}</td></tr></tfoot></table>
      <p className="rwords">{t(`${words} रुपये मात्र`, `${words[0].toUpperCase()}${words.slice(1)} rupees only`)}</p>
      {returned.map((r) => <p className="rback" key={r.id}><strong>{t(`${rupees(r.amount)} ${r.status === "done" ? "वापस किए गए" : "वापस भेजे जा रहे हैं"}`, `${rupees(r.amount)} ${r.status === "done" ? "returned" : "is being returned"}`)}</strong>, {showDay(r.at, lang)}. {r.reason}</p>)}
      {tax && <p className="rtax">{s.tax}</p>}
      <footer><div><p>{p.how === "online" ? t("यह रसीद ऑनलाइन भुगतान के बाद अपने आप बनी है। इस पर हस्ताक्षर की जरूरत नहीं है।", "This receipt was made automatically after an online payment and needs no signature.") : <>{t("राशि लेने वाले", "Received by")}: {p.taken_by}</>}</p><p>{t("रसीद असली है या नहीं, यह QR कोड से जांचें।", "Scan the QR code to check that this receipt is genuine.")}</p></div><svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={t("रसीद जांचने का QR कोड", "QR code to check the receipt")} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${qr.size}v${qr.size}H0z`} /><path fill="#000" d={qr.path} /></svg></footer>
    </article>
  );
}
