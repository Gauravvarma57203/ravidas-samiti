import { ABROAD, DISTRICTS, HOME_STATE, STATES } from "./areas";
import { ascii, YESNO, type Errors, type Option } from "./census";
import { cleanPhone } from "./contact";

const o = (value: string, hi: string, en: string): Option => ({ value, label: { hi, en } });
export const TEMPLE_KINDS = [o("temple", "मंदिर", "Temple"), o("guru-ghar", "गुरु घर", "Guru Ghar"), o("office", "कार्यालय", "Office")];
// The samiti's 11 posts, in its own order. `many`: several people can hold the post.
export const POSTS: (Option & { many?: boolean })[] = [
  o("gaddinashin", "गद्दीनशीन", "Gaddinashin"), { ...o("pujari", "पुजारी", "Pujari"), many: true }, { ...o("bhandari", "भण्डारी", "Bhandari"), many: true }, { ...o("sevadar", "सेवादार", "Sevadar"), many: true },
  o("president", "अध्यक्ष", "President"), o("vice-president", "उपाध्यक्ष", "Vice president"), o("secretary", "सचिव", "Secretary"), o("treasurer", "कोषाध्यक्ष", "Treasurer"), o("director", "संचालक", "Director"), o("joint-secretary", "सह सचिव", "Joint secretary"),
  { ...o("member", "सदस्य", "Member"), many: true },
];
export type Holder = { post: string; name: string; phone: string };
export type Temple = { kind: string; name: string; address: string; city: string; state: string; district: string; pincode: string; phone: string; email: string; contact: string; contactPost: string; timings: string; programmes: string; showNames: string; showPhone: string; holders: Holder[] };
export type TempleInput = Temple & { consent: boolean; password: string; website: string };
export const MAX_HOLDERS = 80;

const rank = (p: string) => POSTS.findIndex((x) => x.value === p);
// One row for every post, even a vacant one, in the samiti's order.
export const withRows = (list: Holder[]): Holder[] => [...list, ...POSTS.filter((p) => !list.some((h) => h.post === p.value)).map((p) => ({ post: p.value, name: "", phone: "" }))].sort((a, b) => rank(a.post) - rank(b.post));
export const blankTemple = (): Temple => ({ kind: "", name: "", address: "", city: "", state: HOME_STATE, district: "", pincode: "", phone: "", email: "", contact: "", contactPost: "", timings: "", programmes: "", showNames: "", showPhone: "", holders: withRows([]) });

export function tidyTemple(raw: unknown): TempleInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (v: unknown, max = 150) => (typeof v === "string" ? v.replaceAll("\0", "").trim().slice(0, max) : "");
  return {
    kind: s(r.kind), name: s(r.name), address: s(r.address, 300), city: s(r.city), state: s(r.state), district: s(r.district), pincode: ascii(s(r.pincode, 12)).replace(/\s/g, ""), phone: s(r.phone, 25), email: s(r.email),
    contact: s(r.contact, 100), contactPost: s(r.contactPost), timings: s(r.timings), programmes: s(r.programmes, 300), showNames: s(r.showNames), showPhone: s(r.showPhone),
    consent: r.consent === true, password: typeof r.password === "string" ? r.password.slice(0, 200) : "", website: s(r.website),
    holders: (Array.isArray(r.holders) ? r.holders.slice(0, MAX_HOLDERS) : []).map((v) => { const h = (v && typeof v === "object" ? v : {}) as Record<string, unknown>; return { post: s(h.post), name: s(h.name, 100), phone: s(h.phone, 25) }; }),
  };
}
export function checkTemple(v: Temple, hi: boolean): Errors {
  const t = (a: string, b: string) => (hi ? a : b), e: Errors = {};
  const need = t("यह जानकारी भरें।", "Please fill this in."), choose = t("एक विकल्प चुनें।", "Please choose one."), has = (l: Option[], x: string) => l.some((k) => k.value === x);
  const badPhone = t("10 अंकों का सही मोबाइल नंबर लिखें। विदेश का नंबर + से शुरू करें।", "Enter a valid 10-digit mobile number. Start overseas numbers with +.");
  for (const k of ["name", "address", "city", "district", "contact"] as const) if (v[k].length < 2) e[k] = need;
  if (!has(TEMPLE_KINDS, v.kind)) e.kind = choose;
  if (!has(STATES, v.state)) e.state = choose;
  if (v.state === HOME_STATE && !has(DISTRICTS, v.district)) e.district = choose;
  if (v.state !== ABROAD && !/^[1-9]\d{5}$/.test(v.pincode)) e.pincode = t("6 अंकों का पिनकोड लिखें।", "Enter a 6-digit PIN code.");
  if (!cleanPhone(v.phone)) e.phone = badPhone;
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = t("ईमेल सही नहीं है।", "This email address is not valid.");
  if (!has(POSTS, v.contactPost)) e.contactPost = choose;
  if (!has(YESNO, v.showNames)) e.showNames = choose;
  if (!has(YESNO, v.showPhone)) e.showPhone = choose;
  const taken = new Set<string>();
  v.holders.forEach((h, i) => {
    const post = POSTS.find((p) => p.value === h.post);
    if (h.name.length === 1 || (h.phone && !h.name)) e[`h${i}.name`] = t("पूरा नाम लिखें।", "Enter the full name.");
    if (h.phone && !cleanPhone(h.phone)) e[`h${i}.phone`] = badPhone;
    if (!post || (h.name && !post.many && taken.has(h.post))) e[`h${i}.name`] = t("इस पद पर एक ही नाम हो सकता है।", "Only one person can hold this post.");
    if (h.name) taken.add(h.post);
  });
  if (!taken.size) e["h0.name"] = t("कम से कम एक पद पर नाम भरें।", "Fill in a name for at least one post.");
  return e;
}
