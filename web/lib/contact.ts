import type { Text } from "./content";

export const REASONS: { value: string; label: Text; event?: boolean }[] = [
  { value: "satsang", label: { hi: "सत्संग", en: "Satsang" }, event: true },
  { value: "darbar", label: { hi: "दरबार", en: "Darbar" }, event: true },
  { value: "programme", label: { hi: "अन्य कार्यक्रम", en: "Another programme" }, event: true },
  { value: "complaint", label: { hi: "शिकायत", en: "Complaint" } },
  { value: "other", label: { hi: "अन्य जानकारी", en: "Something else" } },
];

export type Values = Record<"reason" | "name" | "phone" | "place" | "date" | "message", string>;
export type State = { attempt: number; values: Values; errors: Partial<Record<keyof Values, string>>; failed?: string; ref?: string };

const DIGITS = "०१२३४५६७८९";

// Accepts Hindi digits, spaces, +91 or 0 prefixes, and overseas numbers starting with +.
export function cleanPhone(raw: string): string | null {
  const s = raw.replace(/[०-९]/g, (d) => String(DIGITS.indexOf(d))).replace(/[\s().-]/g, "");
  const local = s.replace(/^(\+91|0091|91(?=\d{10}$)|0)/, "");
  if (/^[6-9]\d{9}$/.test(local)) return `+91${local}`;
  return /^\+(?!91)[1-9]\d{7,14}$/.test(s) ? s : null;
}

export function check(v: Values, hi: boolean, today: string): State["errors"] {
  const t = (a: string, b: string) => (hi ? a : b);
  const e: State["errors"] = {};
  const reason = REASONS.find((r) => r.value === v.reason);
  if (!reason) e.reason = t("संपर्क का कारण चुनें।", "Choose a reason.");
  if (v.name.length < 2 || v.name.length > 100) e.name = t("अपना नाम लिखें।", "Enter your name.");
  if (!cleanPhone(v.phone)) e.phone = t("10 अंकों का सही मोबाइल नंबर लिखें। विदेश का नंबर + से शुरू करें।", "Enter a valid 10-digit mobile number. Start overseas numbers with +.");
  if (v.place.length < 2 || v.place.length > 120) e.place = t("अपना शहर या गांव लिखें।", "Enter your city or village.");
  if (v.message.length < 5) e.message = t("अपना संदेश लिखें।", "Write your message.");
  if (v.message.length > 3000) e.message = t("संदेश 3000 अक्षरों से छोटा रखें।", "Keep the message under 3,000 characters.");
  if (reason?.event && v.date) {
    const d = new Date(`${v.date}T00:00:00Z`);
    const real = /^\d{4}-\d{2}-\d{2}$/.test(v.date) && !isNaN(+d) && d.toISOString().startsWith(v.date);
    if (!real || v.date < today) e.date = t("आज या आगे की तारीख चुनें।", "Choose today or a later date.");
  }
  return e;
}
