import type { Text } from "./content";
import { cleanPhone } from "./contact";

export const SKILLS: { value: string; label: Text }[] = [
  { value: "hindi-typing", label: { hi: "हिंदी टाइपिंग", en: "Hindi typing" } },
  { value: "english-typing", label: { hi: "अंग्रेजी टाइपिंग", en: "English typing" } },
  { value: "word-excel", label: { hi: "वर्ड और एक्सेल", en: "Word and Excel" } },
  { value: "internet", label: { hi: "इंटरनेट और ईमेल", en: "Internet and email" } },
];
export type AValues = Record<"name" | "phone" | "place" | "education" | "experience", string> & { skills: string[] };
export type AState = { attempt: number; values: AValues; errors: Partial<Record<keyof AValues, string>>; failed?: string; ref?: string };

export function checkApply(v: AValues, hi: boolean): AState["errors"] {
  const t = (a: string, b: string) => (hi ? a : b);
  const e: AState["errors"] = {};
  if (v.name.length < 2 || v.name.length > 100) e.name = t("अपना नाम लिखें।", "Enter your name.");
  if (!cleanPhone(v.phone)) e.phone = t("10 अंकों का सही मोबाइल नंबर लिखें।", "Enter a valid 10-digit mobile number.");
  if (v.place.length < 2 || v.place.length > 120) e.place = t("अपना शहर और राज्य लिखें।", "Enter your city and state.");
  if (v.education.length < 2 || v.education.length > 200) e.education = t("अपनी शिक्षा लिखें, जैसे 12वीं या B.A.", "Enter your education, for example Class 12 or B.A.");
  if (v.experience.length > 2000) e.experience = t("अनुभव 2000 अक्षरों से छोटा रखें।", "Keep this under 2,000 characters.");
  return e;
}
