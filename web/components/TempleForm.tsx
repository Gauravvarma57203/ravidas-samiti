"use client";
import { useState } from "react";
import { fieldKit, useSaver } from "./fields";
import { ABROAD, DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { YESNO, type Result } from "@/lib/census";
import type { Lang } from "@/lib/content";
import { checkTemple, MAX_HOLDERS, POSTS, TEMPLE_KINDS, tidyTemple, type Holder, type Temple, type TempleInput } from "@/lib/posts";

type Props = { lang: Lang; initial: Temple; mode: "register" | "edit" | "office" | "officeEdit"; save: (v: TempleInput) => Promise<Result> };

export default function TempleForm({ lang, initial, mode, save }: Props) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const fresh = mode === "register" || mode === "office";
  const [v, setV] = useState(initial);
  const [consent, setConsent] = useState(false);
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");
  const { errors, setErrors, busy, box, dirty, send, problems } = useSaver(lang);
  const { text, select, picks } = fieldKit(lang, errors);
  const put = (p: Partial<Temple>) => { dirty.current = true; setV((o) => ({ ...o, ...p })); };
  const putH = (i: number, p: Partial<Holder>) => put({ holders: v.holders.map((h, n) => (n === i ? { ...h, ...p } : h)) });
  const office = v.kind === "office";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = checkTemple(tidyTemple(v), lang === "hi");
    if (mode === "register" && password.length < 8) found.password = t("कम से कम 8 अक्षर का पासवर्ड बनाएं।", "Use a password of at least 8 characters.");
    if (fresh && !consent) found.consent = t("आगे बढ़ने के लिए सहमति जरूरी है।", "Consent is needed to continue.");
    send(found, () => save({ ...v, consent, password, website }));
  };

  return (
    <form ref={box} onSubmit={submit} noValidate className="census">
      <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>

      <section className="part"><h2>{t("मंदिर या कार्यालय", "Temple or office")}</h2>
        <div className="cform">
          <div className="wide">{picks("kind", t("क्या पंजीकृत करना है?", "What are you registering?"), v.kind, (x) => put({ kind: x }), TEMPLE_KINDS)}</div>
          <div className="wide">{text("name", t("पूरा नाम", "Full name"), v.name, (x) => put({ name: x }), {}, t("जैसे बोर्ड पर लिखा है।", "As written on its board."))}</div>
          <div className="wide">{text("address", t("पता: गली, मोहल्ला या वार्ड", "Address: street, area or ward"), v.address, (x) => put({ address: x }), { maxLength: 300 })}</div>
          {text("city", t("शहर या गांव", "City or village"), v.city, (x) => put({ city: x }))}
          {select("state", t("राज्य", "State"), v.state, (x) => put({ state: x, district: "" }), STATES)}
          {v.state === HOME_STATE ? select("district", t("जिला", "District"), v.district, (x) => put({ district: x }), DISTRICTS) : text("district", v.state === ABROAD ? t("देश", "Country") : t("जिला", "District"), v.district, (x) => put({ district: x }))}
          {text("pincode", v.state === ABROAD ? t("पोस्टल कोड (यदि हो)", "Postal code, if any") : t("पिनकोड", "PIN code"), v.pincode, (x) => put({ pincode: x }), { inputMode: "numeric", maxLength: 12 })}
          {text("timings", office ? t("खुलने का समय (यदि तय हो)", "Opening hours, if fixed") : t("दर्शन का समय (यदि तय हो)", "Darshan timings, if fixed"), v.timings, (x) => put({ timings: x }))}
          {text("email", t("ईमेल (यदि हो)", "Email, if any"), v.email, (x) => put({ email: x }), { type: "email" })}
          <div className="wide">{text("programmes", t("नियमित कार्यक्रम, जैसे सत्संग या अमृतवाणी पाठ (यदि हों)", "Regular programmes such as satsang or Amritvani path, if any"), v.programmes, (x) => put({ programmes: x }), { maxLength: 300 })}</div>
        </div>
      </section>

      <section className="part"><h2>{t("संपर्क व्यक्ति", "Contact person")}</h2>
        <div className="cform">
          {text("contact", t("नाम", "Name"), v.contact, (x) => put({ contact: x }), { maxLength: 100 })}
          {select("contactPost", t("पद", "Post"), v.contactPost, (x) => put({ contactPost: x }), POSTS)}
          <div className="wide">{text("phone", t("मोबाइल नंबर (WhatsApp)", "Mobile number (WhatsApp)"), v.phone, (x) => put({ phone: x }), { type: "tel", maxLength: 20, readOnly: mode === "edit" }, mode === "edit" ? t("नंबर बदलने के लिए समिति से बात करें।", "To change this number, speak to the samiti.") : t("मंदिर या कार्यालय का लॉगिन इसी नंबर से होगा।", "The temple or office will log in with this number."))}</div>
        </div>
      </section>

      <section className="part"><div className="mhead"><h2>{t("पदाधिकारी", "Office-bearers")}</h2><p className="hint">{t("जो पद खाली हो उसे खाली छोड़ दें।", "Leave a post empty if nobody holds it.")}</p></div>
        <div className="cform one posts11">
          {v.holders.map((h, i) => {
            const post = POSTS.find((p) => p.value === h.post), label = post?.label[lang] ?? h.post, nth = v.holders.slice(0, i).filter((x) => x.post === h.post).length, last = v.holders[i + 1]?.post !== h.post;
            return (
              <fieldset key={i}><legend>{label}{nth > 0 && ` ${nth + 1}`}</legend>
                {text(`h${i}.name`, t("नाम", "Name"), h.name, (x) => putH(i, { name: x }), { maxLength: 100 })}
                {text(`h${i}.phone`, t("मोबाइल नंबर (यदि हो)", "Mobile number, if any"), h.phone, (x) => putH(i, { phone: x }), { type: "tel", maxLength: 20 })}
                {nth > 0 && <button type="button" className="undo" onClick={() => { put({ holders: v.holders.filter((_, n) => n !== i) }); setErrors({}); }}>{t(`${label} ${nth + 1} हटाएं`, `Remove ${label} ${nth + 1}`)}</button>}
                {post?.many && last && v.holders.length < MAX_HOLDERS && <button type="button" className="undo add" onClick={() => { put({ holders: [...v.holders.slice(0, i + 1), { post: h.post, name: "", phone: "" }, ...v.holders.slice(i + 1)] }); setErrors({}); }}>{t(`एक और ${label} जोड़ें`, `Add another ${label.toLowerCase()}`)}</button>}
              </fieldset>
            );
          })}
        </div>
      </section>

      <section className="part"><h2>{t("सहमति", "Consent")}</h2>
        <div className="cform">
          <p className="hint wide">{t("सत्यापन के बाद नाम, पता, समय और कार्यक्रम वेबसाइट पर सबको दिखेंगे। पदाधिकारियों के अपने मोबाइल नंबर केवल समिति देखेगी।", "After verification, the name, address, timings and programmes are public on the website. Only the samiti sees office-bearers' own mobile numbers.")}</p>
          {picks("showNames", t("क्या पदाधिकारियों के नाम और पद वेबसाइट पर दिखाएं?", "Show office-bearers' names and posts on the website?"), v.showNames, (x) => put({ showNames: x }), YESNO)}
          {picks("showPhone", t("क्या संपर्क व्यक्ति का मोबाइल नंबर वेबसाइट पर दिखाएं?", "Show the contact person's mobile number on the website?"), v.showPhone, (x) => put({ showPhone: x }), YESNO)}
          {mode === "register" && text("password", t("लॉगिन के लिए पासवर्ड बनाएं", "Create a password for login"), password, setPassword, { type: "password", autoComplete: "new-password", maxLength: 200 }, t("कम से कम 8 अक्षर। इसे किसी को न बताएं।", "At least 8 characters. Do not share it with anyone."))}
          {fresh && (
            <div className="wide"><label className="agree"><input id="f-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? "e-consent" : undefined} />
              <span>{mode === "office" ? t("संपर्क व्यक्ति ने घोषणा और सहमति वाले कागजी फॉर्म पर हस्ताक्षर किए हैं और वह फॉर्म मेरे पास है।", "The contact person has signed the paper form with the declaration and consent, and I have that form.")
                : t("मैं घोषणा करता/करती हूं कि यह जानकारी सही है और मुझे यह पंजीयन करने का अधिकार है। मैंने पदाधिकारियों से पूछकर उनके नाम और नंबर दिए हैं, और समिति द्वारा सत्यापन की सहमति देता/देती हूं।", "I declare that these details are correct and that I am authorised to register. I have given office-bearers' names and numbers with their permission, and I consent to verification by the samiti.")}</span></label>
              {errors.consent && <p className="err" id="e-consent">{errors.consent}</p>}
              {mode === "register" && <p className="hint"><a href={`/${lang}/legal/privacy`} target="_blank">{t("गोपनीयता नीति पढ़ें", "Read the privacy policy")}</a></p>}</div>
          )}
          <div className="wide">{problems}
            <button className="btn dark" disabled={busy}>{busy ? t("सहेजा जा रहा है…", "Saving…") : mode === "register" ? t("पंजीयन भेजें", "Send registration") : t("सहेजें", "Save")}</button>
          </div>
        </div>
      </section>
    </form>
  );
}
