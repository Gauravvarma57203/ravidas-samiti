import { saveElection } from "./actions";
import Place from "@/components/Place";
import type { Election } from "@/lib/elections";
import { areaOf } from "@/lib/elections";
import { practice } from "@/lib/voting";

export default function ElectionForm({ e }: { e?: Election }) {
  const T = ({ k, l, area }: { k: "title_hi" | "title_en" | "place_hi" | "place_en" | "body_hi" | "body_en"; l: string; area?: boolean }) => <label className={area ? "wide" : undefined}><span>{l}</span>{area ? <textarea name={k} rows={4} maxLength={6000} defaultValue={e?.[k]} /> : <input name={k} maxLength={200} defaultValue={e?.[k]} />}</label>;
  const D = ({ k, l }: { k: "nom_from" | "nom_to" | "withdraw_to" | "poll_day"; l: string }) => <label><span>{l} *</span><input type="date" name={k} required defaultValue={e?.[k]} /></label>;
  return (
    <form action={saveElection} className="aform">{e && <input type="hidden" name="id" value={e.id} />}
      <T k="title_hi" l="चुनाव का नाम, हिंदी *" /><T k="title_en" l="नाम, अंग्रेजी" />
      {e ? <p className="wide hint">क्षेत्र: {areaOf(e, "hi")}. इसे बाद में बदला नहीं जा सकता।</p> : <><label className="wide"><span>किस समिति का चुनाव? *</span><select name="level" defaultValue="district"><option value="national">राष्ट्रीय (राज्य और जिला नहीं देखा जाएगा)</option><option value="state">प्रदेश (जिला नहीं देखा जाएगा)</option><option value="district">जिला</option></select></label><Place district="Sagar" /></>}
      <D k="nom_from" l="नामांकन शुरू" /><D k="nom_to" l="नामांकन की आखिरी तारीख" /><D k="withdraw_to" l="नाम वापसी की आखिरी तारीख" /><D k="poll_day" l="मतदान की तारीख" />
      <T k="place_hi" l="मतदान केंद्र, हिंदी" /><T k="place_en" l="मतदान केंद्र, अंग्रेजी" />
      <label><span>नामांकन शुल्क (रुपये, 0 लिखने पर निःशुल्क)</span><input name="fee" inputMode="numeric" defaultValue={e?.fee ?? 0} /></label><label className="tick"><input type="checkbox" name="published" defaultChecked={e?.published} />वेबसाइट पर दिखाएं</label>
      <T k="body_hi" l="नियम और जानकारी, हिंदी" area /><T k="body_en" l="नियम और जानकारी, अंग्रेजी" area />
      {practice() ? <><label className="tick wide"><input type="checkbox" name="online" defaultChecked={e?.online} />ऑनलाइन मतदान का अभ्यास करें (इसका परिणाम असली चुनाव के लिए मान्य नहीं है)</label><label><span>मतदान शुरू (घंटा, 0 से 23)</span><input name="from_hour" inputMode="numeric" defaultValue={e?.from_hour ?? 8} /></label><label><span>मतदान बंद (घंटा, 1 से 24)</span><input name="to_hour" inputMode="numeric" defaultValue={e?.to_hour ?? 17} /></label></>
        : <><input type="hidden" name="from_hour" value={e?.from_hour ?? 8} /><input type="hidden" name="to_hour" value={e?.to_hour ?? 17} /><p className="wide hint">ऑनलाइन मतदान बंद है। इसे स्वतंत्र सुरक्षा जांच के बाद ही चालू किया जा सकता है। मतदान केंद्र पर मतपत्र से मतदान कराएं और यहां परिणाम लिखें।</p></>}
      <div className="wide"><button className="btn">सहेजें</button></div>
    </form>
  );
}
