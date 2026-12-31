import { redirect } from "next/navigation";
import { saveMoneySettings, saveRates } from "../actions";
import Tabs from "../Tabs";
import Bar from "../../Bar";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { mode } from "@/lib/gateway";
import { rupees, share } from "@/lib/rupees";
import { services } from "@/lib/sanskar";
import { setting } from "@/lib/setting";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", fee: "राशि पूरे रुपयों में लिखें। शुल्क न हो तो 0 लिखें।", pan: "पैन 10 अक्षरों का होता है, जैसे ABCDE1234F।" };
const MODE = { off: "भुगतान कंपनी की कुंजी अभी नहीं लगी है, इसलिए यह चालू करने पर भी ऑनलाइन भुगतान नहीं दिखेगा।", demo: "अभी अभ्यास मोड है। भुगतान नकली होंगे।", test: "अभी टेस्ट कुंजी लगी है। भुगतान नकली होंगे।", live: "असली भुगतान कुंजी लगी है। चालू करते ही असली पैसा आएगा।" };

export default async function Settings({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (who.role !== "super") redirect("/admin/money");
  const [s, list] = await Promise.all([setting(), services()]), raw = reader(await searchParams)("note");
  const on = (k: "online" | "sanskar" | "halls", l: string, hint: string) => <div className="wide"><label className="tick"><input type="checkbox" name={k} defaultChecked={s[k]} />{l}</label><p className="hint">{hint}</p></div>;
  return (
    <>
      <Bar who={who} now="money" />
      <main className="abody">
        <h1>शुल्क और सेटिंग</h1><Tabs who={who} now="/admin/money/settings" />
        {Object.hasOwn(NOTES, raw) && <p className={raw === "saved" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <form action={saveMoneySettings} className="aform">
          <h2>वेबसाइट पर क्या चालू है</h2>
          {on("online", "ऑनलाइन दान और भुगतान", MODE[mode()])}
          {on("sanskar", "संस्कार का रेट कार्ड और बुकिंग", "समिति से दरें पक्की होने के बाद ही चालू करें।")}
          {on("halls", "भवन और छात्रावास की बुकिंग", "पहले भवन जोड़ें और नियम लिखें।")}
          <h2>शुल्क (रुपये, 0 लिखने पर कोई शुल्क नहीं)</h2>
          <label><span>सदस्यता, हर वित्तीय वर्ष</span><input name="membership" inputMode="numeric" defaultValue={s.membership} /></label>
          <label><span>वैवाहिक पंजीयन, एक बार (सुझाव 251 से 501)</span><input name="match" inputMode="numeric" defaultValue={s.match} /></label>
          <label><span>सामूहिक विवाह, हर जोड़े से (सुझाव 11,000 से 21,000)</span><input name="wedding" inputMode="numeric" defaultValue={s.wedding} /></label>
          <h2>रसीद पर</h2>
          <label><span>समिति का पैन</span><input name="pan" maxLength={10} defaultValue={s.pan} /></label>
          <label className="wide"><span>आयकर छूट की लाइन (केवल मंजूरी मिलने पर)</span><textarea name="tax" rows={3} maxLength={600} defaultValue={s.tax} /></label>
          <p className="wide hint">इसे खाली रखें जब तक समिति को आयकर विभाग की मंजूरी न मिले। मंजूरी क्रमांक और शब्द अपने चार्टर्ड अकाउंटेंट से लें। यह केवल असली दान की रसीद पर छपती है। छूट के लिए दानदाता को आयकर विभाग का अलग प्रमाण पत्र भी देना पड़ सकता है।</p>
          <div className="wide"><button className="btn">सहेजें</button></div>
        </form>
        <h2>संस्कार का रेट कार्ड</h2>
        <form action={saveRates}>
          <div className="scroll"><table className="rows"><thead><tr>{["संस्कार", "दक्षिणा", "किट", "अभी कुल", "आचार्य को 80%", "कल्याण कोष 20%"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{list.map((x) => { const p = share(x.dakshina); return <tr key={x.id}><td>{x.name_hi}</td><td><input name={`d-${x.id}`} inputMode="numeric" defaultValue={x.dakshina} aria-label={`${x.name_hi}: दक्षिणा`} /></td><td><input name={`k-${x.id}`} inputMode="numeric" defaultValue={x.kit} aria-label={`${x.name_hi}: किट`} /></td><td className="num">{rupees(x.dakshina + x.kit)}</td><td className="num">{rupees(p.acharya)}</td><td className="num">{rupees(p.fund)}</td></tr>; })}</tbody></table></div>
          <p className="hint">नई दरें आगे की बुकिंग पर लगेंगी। पुरानी बुकिंग की राशि नहीं बदलेगी।</p><p><button className="btn">रेट कार्ड सहेजें</button></p>
        </form>
      </main>
    </>
  );
}
