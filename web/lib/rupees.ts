import type { Lang, Text } from "./content";

// Safe to use in the browser too: names, amounts in figures and in words, and the financial year.
const T = (hi: string, en: string): Text => ({ hi, en });
export const PURPOSES = { donation: T("दान", "Donation"), membership: T("सदस्यता शुल्क", "Membership fee"), match: T("वैवाहिक पंजीयन शुल्क", "Matrimonial registration fee"), wedding: T("सामूहिक विवाह शुल्क", "Mass wedding fee"), sanskar: T("संस्कार सेवा", "Ceremony"), hall: T("भवन का किराया", "Hall rent"), yatra: T("तीर्थ यात्रा", "Pilgrimage"), affiliation: T("पार्टनर संबद्धता शुल्क", "Partner affiliation fee"), share: T("पार्टनर का कल्याण कोष अंशदान", "Partner's welfare fund share"), election: T("चुनाव नामांकन शुल्क", "Election nomination fee") };
export type Purpose = keyof typeof PURPOSES;
export const isPurpose = (v: unknown): v is Purpose => typeof v === "string" && Object.hasOwn(PURPOSES, v);
export const HOWS = { online: T("ऑनलाइन", "Online"), cash: T("नकद", "Cash"), upi: T("UPI", "UPI"), bank: T("बैंक ट्रांसफर", "Bank transfer"), cheque: T("चेक", "Cheque") };
export type How = keyof typeof HOWS;
export const isHow = (v: unknown): v is How => typeof v === "string" && Object.hasOwn(HOWS, v);
const METHODS: Record<string, Text> = { upi: HOWS.upi, card: T("कार्ड", "Card"), netbanking: T("नेट बैंकिंग", "Net banking"), wallet: T("वॉलेट", "Wallet") };
export const howText = (how: How, method: string, lang: Lang) => HOWS[how][lang] + (METHODS[method] ? ` (${METHODS[method][lang]})` : "");
export const CAUSES = [{ value: "general", label: T("जहां सबसे ज्यादा जरूरत हो", "Where it is needed most") }, { value: "education", label: T("शिक्षा और छात्रवृत्ति", "Education and scholarships") }, { value: "health", label: T("इलाज में मदद", "Help with medical treatment") }, { value: "welfare", label: T("गरीब परिवारों के विवाह और अंतिम संस्कार", "Weddings and last rites of poor families") }, { value: "temple", label: T("मंदिर और सत्संग", "Temples and satsang") }];

export const rupees = (n: number) => `${n < 0 ? "-" : ""}₹${Math.abs(n).toLocaleString("en-IN")}`;
// 1 April to 31 March, written 2026-27.
export function yearOf(day: string) { const [y, m] = day.split("-").map(Number), a = m >= 4 ? y : y - 1; return `${a}-${String((a + 1) % 100).padStart(2, "0")}`; }
export const receiptName = (p: { receipt_year: string; receipt_no: number; test: boolean }) => `${p.test ? "TEST/" : ""}${p.receipt_year}/${String(p.receipt_no).padStart(5, "0")}`;

export const HI = "शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे".split(" ");
const EN = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
export function inWords(n: number, lang: Lang): string {
  const two = (x: number) => (lang === "hi" ? HI[x] : x < 20 ? EN[x] : TENS[Math.floor(x / 10)] + (x % 10 ? `-${EN[x % 10]}` : ""));
  if (n < 100) return two(n);
  const out: string[] = [];
  for (const [size, hi, en] of [[1e7, "करोड़", "crore"], [1e5, "लाख", "lakh"], [1000, "हजार", "thousand"], [100, "सौ", "hundred"]] as const) {
    const k = Math.floor(n / size);
    if (k) { out.push(inWords(k, lang), lang === "hi" ? hi : en); n %= size; }
  }
  if (n) out.push(two(n));
  return out.join(" ");
}
// The samiti's rule: 80% of the dakshina goes to the acharya, 20% to the welfare fund. The two parts always add up exactly.
export const share = (dakshina: number) => { const acharya = Math.round(dakshina * 0.8); return { acharya, fund: dakshina - acharya }; };
