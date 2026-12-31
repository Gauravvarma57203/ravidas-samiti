import { ABROAD, DISTRICTS, HOME_STATE, STATES } from "./areas";
import { cleanPhone } from "./contact";
import type { Text } from "./content";
import { GROUPS, jobOptions } from "./occupations";

// Shared by the form in the browser and the checks on the server.
export type Option = { value: string; label: Text };
const o = (value: string, hi: string, en: string): Option => ({ value, label: { hi, en } });

export const RELATIONS = [o("self", "मुखिया स्वयं", "Head of family"), o("spouse", "पति / पत्नी", "Husband or wife"), o("son", "पुत्र", "Son"), o("daughter", "पुत्री", "Daughter"), o("father", "पिता", "Father"), o("mother", "माता", "Mother"), o("brother", "भाई", "Brother"), o("sister", "बहन", "Sister"), o("daughter-in-law", "बहू", "Daughter-in-law"), o("son-in-law", "दामाद", "Son-in-law"), o("grandchild", "पोता-पोती / नाती-नातिन", "Grandchild"), o("other", "अन्य", "Other")];
export const GENDERS = [o("male", "पुरुष", "Male"), o("female", "महिला", "Female"), o("other", "अन्य", "Other")];
export const MARITAL = [o("single", "अविवाहित", "Unmarried"), o("married", "विवाहित", "Married"), o("other", "अन्य", "Other")];
export const BLOOD = [...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => o(b, b, b)), o("unknown", "पता नहीं", "Not known")];
export const HOUSE = [o("own", "स्वयं का मकान", "Own house"), o("rent", "किराए का मकान", "Rented house")];
export const YESNO = [o("yes", "हां", "Yes"), o("no", "नहीं", "No")];

export type Extra = { key: string; label: Text; options?: Option[]; optional?: boolean };
const x = (key: string, hi: string, en: string, options?: Option[], optional = false): Extra => ({ key, label: { hi, en }, options, optional });
export const KINDS: (Option & { extra: Extra[] })[] = [
  { ...o("student", "विद्यार्थी", "Student"), extra: [x("course", "कक्षा या कोर्स", "Class or course"), x("school", "स्कूल या कॉलेज", "School or college")] },
  { ...o("shopkeeper", "दुकानदार / व्यापारी", "Shopkeeper or trader"), extra: [x("job", "दुकान का प्रकार", "Type of shop", jobOptions(3)), x("shop", "दुकान का नाम", "Name of the shop", undefined, true)] },
  { ...o("employee", "नौकरीपेशा", "Employee"), extra: [x("sector", "नौकरी", "Employer", [o("government", "सरकारी", "Government"), o("private", "प्राइवेट", "Private")]), x("post", "पद", "Post"), x("department", "विभाग या कंपनी", "Department or company")] },
  { ...o("politician", "जनप्रतिनिधि / नेता", "Political leader"), extra: [x("party", "पार्टी", "Party"), x("post", "पद", "Post"), x("time", "पद की स्थिति", "Is the post current?", [o("current", "वर्तमान", "Current"), o("former", "पूर्व", "Former")])] },
  { ...o("sadhu", "साधु / संत", "Sadhu or sant"), extra: [x("duty", "जवाबदारी, जैसे महंत, ग्रंथी, पुजारी", "Responsibility, for example mahant, granthi or pujari"), x("temple", "किस मंदिर से जुड़े हैं", "Temple you belong to", undefined, true), x("practice", "क्या करते हैं", "What you do", [o("amritvani", "अमृतवाणी का पाठ", "Read Amritvani"), o("granth", "ग्रंथ का पाठ", "Read the Granth"), o("bhajan", "भजन", "Sing bhajans"), o("none", "इनमें से कुछ नहीं", "None of these")])] },
  { ...o("occupation", "अन्य व्यवसाय", "Other occupation"), extra: [x("job", "काम", "Occupation", GROUPS.flatMap((_, i) => jobOptions(i)))] },
  { ...o("home", "गृहिणी / घर का काम", "Homemaker"), extra: [] },
  { ...o("retired", "सेवानिवृत्त", "Retired"), extra: [] },
  { ...o("none", "अभी कोई काम नहीं / छोटा बच्चा", "Not working, or a young child"), extra: [] },
];

export type Member = { id: string; name: string; relation: string; gender: string; dob: string; marital: string; education: string; kind: string; detail: Record<string, string>; blood: string; phone: string };
export type Family = { father: string; gotra: string; native: string; address: string; city: string; state: string; district: string; pincode: string; house: string; phone: string; email: string; outstation: string; donate: string; showPhone: string; members: Member[] };
export type Input = Family & { consent: boolean; password: string; website: string };
export type Errors = Record<string, string>;
export type Result = { errors?: Errors; failed?: string };

export const blankMember = (relation = "", kind = ""): Member => ({ id: "", name: "", relation, gender: "", dob: "", marital: "", education: "", kind, detail: {}, blood: "", phone: "" });
export const blankFamily = (kind = ""): Family => ({ father: "", gotra: "", native: "", address: "", city: "", state: HOME_STATE, district: "", pincode: "", house: "", phone: "", email: "", outstation: "", donate: "", showPhone: "", members: [blankMember("self", kind)] });
export const MAX_MEMBERS = 40;

const DIGITS = "०१२३४५६७८९";
export const ascii = (s: string) => s.replace(/[०-९]/g, (d) => String(DIGITS.indexOf(d)));

// Never trust what the browser sends: keep only known fields, as short trimmed text.
export function tidy(raw: unknown): Input {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (v: unknown, max = 150) => (typeof v === "string" ? v.replaceAll("\0", "").trim().slice(0, max) : "");
  const list = Array.isArray(r.members) ? r.members.slice(0, MAX_MEMBERS) : [];
  return {
    father: s(r.father), gotra: s(r.gotra), native: s(r.native), address: s(r.address, 300), city: s(r.city), state: s(r.state), district: s(r.district), pincode: ascii(s(r.pincode, 12)).replace(/\s/g, ""),
    house: s(r.house), phone: s(r.phone, 25), email: s(r.email), outstation: s(r.outstation, 300), donate: s(r.donate), showPhone: s(r.showPhone),
    consent: r.consent === true, password: typeof r.password === "string" ? r.password.slice(0, 200) : "", website: s(r.website),
    members: list.map((v) => {
      const m = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, d = (m.detail && typeof m.detail === "object" ? m.detail : {}) as Record<string, unknown>;
      const kind = s(m.kind), extra = KINDS.find((k) => k.value === kind)?.extra ?? [];
      return { id: /^\d{1,15}$/.test(s(m.id)) ? s(m.id) : "", name: s(m.name, 100), relation: s(m.relation), gender: s(m.gender), dob: s(m.dob, 10), marital: s(m.marital), education: s(m.education), kind, blood: s(m.blood), phone: s(m.phone, 25), detail: Object.fromEntries(extra.map((e) => [e.key, s(d[e.key])]).filter(([, val]) => val)) };
    }),
  };
}

export const realDay = (d: string) => { const v = new Date(`${d}T00:00:00Z`); return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(+v) && v.toISOString().startsWith(d); };
export function ageOn(dob: string, today: string) {
  const [y, m, d] = dob.split("-").map(Number), [ty, tm, td] = today.split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}
export const indiaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export function checkFamily(v: Family, hi: boolean, today: string, phoneOptional = false): Errors {
  const t = (a: string, b: string) => (hi ? a : b), e: Errors = {};
  const need = t("यह जानकारी भरें।", "Please fill this in."), choose = t("एक विकल्प चुनें।", "Please choose one.");
  const has = (list: Option[], val: string) => list.some((k) => k.value === val);
  const badPhone = t("10 अंकों का सही मोबाइल नंबर लिखें। विदेश का नंबर + से शुरू करें।", "Enter a valid 10-digit mobile number. Start overseas numbers with +.");
  for (const k of ["father", "native", "address", "city", "district"] as const) if (v[k].length < 2) e[k] = need;
  if (!has(STATES, v.state)) e.state = choose;
  if (v.state === HOME_STATE && !has(DISTRICTS, v.district)) e.district = choose;
  if (v.state !== ABROAD && !/^[1-9]\d{5}$/.test(v.pincode)) e.pincode = t("6 अंकों का पिनकोड लिखें।", "Enter a 6-digit PIN code.");
  if (!has(HOUSE, v.house)) e.house = choose;
  if ((v.phone || !phoneOptional) && !cleanPhone(v.phone)) e.phone = badPhone;
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = t("ईमेल सही नहीं है।", "This email address is not valid.");
  if (!has(YESNO, v.donate)) e.donate = choose;
  if (!has(YESNO, v.showPhone)) e.showPhone = choose;
  if (!v.members.length) e["m0.name"] = need;
  v.members.forEach((m, i) => {
    const p = `m${i}.`;
    if (m.name.length < 2) e[p + "name"] = need;
    if (i === 0 ? m.relation !== "self" : m.relation === "self" || !has(RELATIONS, m.relation)) e[p + "relation"] = choose;
    if (!has(GENDERS, m.gender)) e[p + "gender"] = choose;
    if (!has(MARITAL, m.marital)) e[p + "marital"] = choose;
    if (!has(BLOOD, m.blood)) e[p + "blood"] = choose;
    if (!realDay(m.dob) || m.dob > today || ageOn(m.dob, today) > 120) e[p + "dob"] = t("सही जन्मतिथि चुनें।", "Choose a valid date of birth.");
    else if (i === 0 && ageOn(m.dob, today) < 18) e[p + "dob"] = t("मुखिया की उम्र 18 वर्ष या अधिक होनी चाहिए।", "The head of family must be 18 or older.");
    if (m.phone && !cleanPhone(m.phone)) e[p + "phone"] = badPhone;
    const kind = KINDS.find((k) => k.value === m.kind);
    if (!kind) e[p + "kind"] = choose;
    for (const f of kind?.extra ?? []) {
      const val = m.detail[f.key] ?? "";
      if (f.options ? !has(f.options, val) : !f.optional && !val) e[`${p}detail.${f.key}`] = f.options ? choose : need;
    }
  });
  return e;
}

export const nameOf = (list: Option[], value: string, lang: "hi" | "en") => list.find((k) => k.value === value)?.label[lang] ?? value;
export function workOf(m: Pick<Member, "kind" | "detail">, lang: "hi" | "en") {
  const kind = KINDS.find((k) => k.value === m.kind);
  if (!kind) return "";
  const parts = kind.extra.map((f) => (m.detail[f.key] ? (f.options ? nameOf(f.options, m.detail[f.key], lang) : m.detail[f.key]) : "")).filter(Boolean);
  return [kind.label[lang], ...parts].join(", ");
}
export const STATUS: Record<string, Text> = { pending: { hi: "जांच बाकी है", en: "Waiting for checks" }, recommended: { hi: "जिले ने अनुशंसा कर दी", en: "Recommended by the district" }, approved: { hi: "सत्यापित", en: "Verified" }, returned: { hi: "सुधार चाहिए", en: "Needs correction" } };
