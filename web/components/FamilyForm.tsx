"use client";
import { useState } from "react";
import { fieldKit, useSaver } from "./fields";
import { ABROAD, DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { blankMember, BLOOD, checkFamily, GENDERS, HOUSE, indiaToday, KINDS, MARITAL, MAX_MEMBERS, RELATIONS, tidy, YESNO, type Family, type Input, type Member, type Result } from "@/lib/census";
import type { Lang } from "@/lib/content";

type Props = { lang: Lang; initial: Family; mode: "register" | "edit" | "office" | "officeEdit"; save: (v: Input) => Promise<Result> };

export default function FamilyForm({ lang, initial, mode, save }: Props) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const fresh = mode === "register" || mode === "office"; // consent is taken once, with the first form
  const [v, setV] = useState(initial);
  const [consent, setConsent] = useState(false);
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");
  const { errors, setErrors, busy, box, dirty, send, problems } = useSaver(lang);

  const put = (p: Partial<Family>) => { dirty.current = true; setV((o) => ({ ...o, ...p })); };
  const putM = (i: number, p: Partial<Member>) => { dirty.current = true; setV((o) => ({ ...o, members: o.members.map((m, n) => (n === i ? { ...m, ...p } : m)) })); };

  const { text, select, picks } = fieldKit(lang, errors);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = checkFamily(tidy(v), lang === "hi", indiaToday(), mode.startsWith("office"));
    if (mode === "register" && password.length < 8) found.password = t("कम से कम 8 अक्षर का पासवर्ड बनाएं।", "Use a password of at least 8 characters.");
    if (fresh && !consent) found.consent = t("आगे बढ़ने के लिए सहमति जरूरी है।", "Consent is needed to continue.");
    send(found, () => save({ ...v, consent, password, website }));
  };

  return (
    <form ref={box} onSubmit={submit} noValidate className="census">
      <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>

      <section className="part"><h2>{t("परिवार और पता", "Family and address")}</h2>
        <div className="cform">
          {text("father", t("मुखिया के पिता या पति का नाम", "Name of the head's father or husband"), v.father, (x) => put({ father: x }))}
          {text("gotra", t("गोत्र / उपजाति", "Gotra or sub-caste"), v.gotra, (x) => put({ gotra: x }))}
          {text("phone", t("मुखिया का मोबाइल नंबर (WhatsApp)", "Head's mobile number (WhatsApp)"), v.phone, (x) => put({ phone: x }), { type: "tel", maxLength: 20, readOnly: mode === "edit" }, mode === "edit" ? t("नंबर बदलने के लिए समिति से बात करें।", "To change this number, speak to the samiti.") : mode === "register" ? t("इसी नंबर से लॉगिन होगा।", "You will log in with this number.") : t("मोबाइल न हो तो खाली छोड़ें।", "Leave empty if the family has no mobile."))}
          {text("email", t("ईमेल (यदि हो)", "Email, if any"), v.email, (x) => put({ email: x }), { type: "email" })}
          <div className="wide">{text("address", t("वर्तमान पता: मकान नं., गली, मोहल्ला या वार्ड", "Current address: house no., street, area or ward"), v.address, (x) => put({ address: x }), { maxLength: 300 })}</div>
          {text("city", t("शहर या गांव", "City or village"), v.city, (x) => put({ city: x }))}
          {select("state", t("राज्य", "State"), v.state, (x) => put({ state: x, district: "" }), STATES)}
          {v.state === HOME_STATE ? select("district", t("जिला", "District"), v.district, (x) => put({ district: x }), DISTRICTS) : text("district", v.state === ABROAD ? t("देश", "Country") : t("जिला", "District"), v.district, (x) => put({ district: x }))}
          {text("pincode", v.state === ABROAD ? t("पोस्टल कोड (यदि हो)", "Postal code, if any") : t("पिनकोड", "PIN code"), v.pincode, (x) => put({ pincode: x }), { inputMode: "numeric", maxLength: 12 })}
          <div className="wide">{text("native", t("मूल निवास: ग्राम, शहर, जिला और राज्य", "Native place: village, city, district and state"), v.native, (x) => put({ native: x }))}</div>
          {picks("house", t("आवास", "Housing"), v.house, (x) => put({ house: x }), HOUSE)}
          <div className="wide">{text("outstation", t("दूसरे राज्य या विदेश में रहने वाले सदस्य (यदि हों): नाम और शहर या देश", "Members living in another state or abroad, if any: name and city or country"), v.outstation, (x) => put({ outstation: x }), { maxLength: 300 })}</div>
        </div>
      </section>

      {v.members.map((m, i) => {
        const p = `m${i}.`, kind = KINDS.find((k) => k.value === m.kind);
        return (
          <section className="part" key={i}>
            <div className="mhead"><h2>{i === 0 ? t("परिवार के मुखिया", "Head of the family") : m.name || t(`सदस्य ${i + 1}`, `Member ${i + 1}`)}</h2>
              {i > 0 && <button type="button" className="undo" onClick={() => { if (!m.name || window.confirm(t(`${m.name} को फॉर्म से हटाएं?`, `Remove ${m.name} from the form?`))) { put({ members: v.members.filter((_, n) => n !== i) }); setErrors({}); } }}>{t("इस सदस्य को हटाएं", "Remove this member")}</button>}</div>
            <div className="cform">
              {text(p + "name", t("पूरा नाम", "Full name"), m.name, (x) => putM(i, { name: x }), { maxLength: 100 })}
              {i > 0 && select(p + "relation", t("मुखिया से संबंध", "Relation to the head"), m.relation, (x) => putM(i, { relation: x }), RELATIONS.slice(1))}
              {text(p + "dob", t("जन्मतिथि", "Date of birth"), m.dob, (x) => putM(i, { dob: x }), { type: "date", max: indiaToday() }, t("तारीख पता न हो तो अनुमानित वर्ष की 1 जनवरी चुनें।", "If you do not know the date, choose 1 January of the likely year."))}
              {select(p + "gender", t("लिंग", "Gender"), m.gender, (x) => putM(i, { gender: x }), GENDERS)}
              {select(p + "marital", t("वैवाहिक स्थिति", "Marital status"), m.marital, (x) => putM(i, { marital: x }), MARITAL)}
              {text(p + "education", t("शिक्षा (यदि हो)", "Education, if any"), m.education, (x) => putM(i, { education: x }))}
              {select(p + "blood", t("ब्लड ग्रुप", "Blood group"), m.blood, (x) => putM(i, { blood: x }), BLOOD)}
              {i > 0 && text(p + "phone", t("मोबाइल नंबर (यदि हो)", "Mobile number, if any"), m.phone, (x) => putM(i, { phone: x }), { type: "tel", maxLength: 20 })}
              {select(p + "kind", t("क्या करते हैं", "What they do"), m.kind, (x) => putM(i, { kind: x, detail: {} }), KINDS)}
              {kind?.extra.map((f) => {
                const key = `${p}detail.${f.key}`, label = f.label[lang] + (f.optional ? t(" (यदि हो)", ", if any") : ""), set = (x: string) => putM(i, { detail: { ...m.detail, [f.key]: x } });
                return f.options ? select(key, label, m.detail[f.key] ?? "", set, f.options, m.kind === "occupation") : text(key, label, m.detail[f.key] ?? "", set);
              })}
            </div>
          </section>
        );
      })}
      <div className="addrow"><button type="button" className="btn line ink" disabled={v.members.length >= MAX_MEMBERS} onClick={() => put({ members: [...v.members, blankMember()] })}>{t("एक और सदस्य जोड़ें", "Add another member")}</button></div>

      <section className="part"><h2>{t("सहमति", "Consent")}</h2>
        <div className="cform">
          {picks("donate", t("क्या 18 से 60 वर्ष के पात्र सदस्य जरूरत पड़ने पर रक्तदान के लिए सहमत हैं?", "Do eligible members aged 18 to 60 agree to donate blood when needed?"), v.donate, (x) => put({ donate: x }), YESNO, t("“हां” चुनने पर उनका नाम, ब्लड ग्रुप और शहर सत्यापित सदस्यों को दिखेगा।", "If you choose Yes, verified members will see their name, blood group and city."))}
          {picks("showPhone", t("क्या समाज के सत्यापित सदस्य आपका मोबाइल नंबर देख सकते हैं?", "May verified members of the community see your mobile number?"), v.showPhone, (x) => put({ showPhone: x }), YESNO, t("“नहीं” चुनने पर नंबर केवल समिति को दिखेगा।", "If you choose No, only the samiti will see it."))}
          {mode === "register" && text("password", t("लॉगिन के लिए पासवर्ड बनाएं", "Create a password for login"), password, setPassword, { type: "password", autoComplete: "new-password", maxLength: 200 }, t("कम से कम 8 अक्षर। इसे किसी को न बताएं।", "At least 8 characters. Do not share it with anyone."))}
          {fresh && (
            <div className="wide"><label className="agree"><input id="f-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? "e-consent" : undefined} />
              <span>{mode === "office" ? t("मुखिया ने घोषणा और सहमति वाले कागजी फॉर्म पर हस्ताक्षर किए हैं और वह फॉर्म मेरे पास है।", "The head of the family has signed the paper form with the declaration and consent, and I have that form.")
                : t("मैं घोषणा करता/करती हूं कि यह जानकारी मेरी जानकारी के अनुसार सही है। मैं अपने और परिवार के बच्चों के लिए, और परिवार के वयस्क सदस्यों से पूछकर, इस जानकारी के उपयोग और समिति द्वारा सत्यापन की सहमति देता/देती हूं।", "I declare that these details are correct to the best of my knowledge. For myself and the children of the family, and having asked its adult members, I consent to their use and to verification by the samiti.")}</span></label>
              {errors.consent && <p className="err" id="e-consent">{errors.consent}</p>}
              <p className="hint">{t("सत्यापन के बाद 18 वर्ष या उससे बड़े सदस्यों का नाम, काम और शहर सत्यापित सदस्यों की सूची में दिखेगा। बच्चों की जानकारी, जन्मतिथि और घर का पता नहीं दिखेगा।", "After verification, verified members can see the name, work and city of members aged 18 or older. Children's details, dates of birth and home addresses are not shown.")}</p>
              {mode === "register" && <p className="hint"><a href={`/${lang}/legal/privacy`} target="_blank">{t("गोपनीयता नीति पढ़ें", "Read the privacy policy")}</a></p>}</div>
          )}
          <div className="wide">
            {problems}
            <button className="btn dark" disabled={busy}>{busy ? t("सहेजा जा रहा है…", "Saving…") : mode === "register" ? t("पंजीयन भेजें", "Send registration") : t("सहेजें", "Save")}</button>
          </div>
        </div>
      </section>
    </form>
  );
}
