import { payFor } from "@/app/[lang]/pay/actions";
import type { Lang } from "@/lib/content";
import { bill, onlineOpen } from "@/lib/pay";
import { rupees, type Purpose } from "@/lib/rupees";

// What is owed for one thing, with a pay button.
export default async function PayBill({ purpose, item, code, lang }: { purpose: Purpose; item: string; code: string; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), [b, online] = await Promise.all([bill(purpose, item), onlineOpen()]);
  if (!b || !b.total) return null;
  return (
    <section className="part noprint"><h2>{b.due ? t(`${rupees(b.due)} देना बाकी है`, `${rupees(b.due)} to pay`) : t("पूरा भुगतान मिल गया", "Fully paid")}</h2><div>
      <dl className="facts">{b.lines.map((x, i) => <div key={i}><dt>{x[lang]}</dt><dd>{rupees(x.amount)}</dd></div>)}</dl>
      {b.due > 0 && (online ? <form action={payFor}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="purpose" value={purpose} /><input type="hidden" name="key" value={code} /><button className="btn">{t("ऑनलाइन भुगतान करें", "Pay online")}</button></form> : <p>{t("समिति के कार्यालय में भुगतान करें और रसीद जरूर लें।", "Pay at the samiti's office and always take a receipt.")}</p>)}
      {b.due > 0 && <p>{t("समिति की रसीद के बिना किसी को पैसे न दें।", "Never pay anyone without a receipt from the samiti.")}</p>}
    </div></section>
  );
}
