import type { Text } from "./content";

// Kinds of partner business. goods: sold in the store. food: an FSSAI licence is needed. Safe to use in the browser.
const T = (hi: string, en: string): Text => ({ hi, en });
export const CATS = {
  grocery: { label: T("किराना और मसाले", "Groceries and spices"), goods: true, food: true },
  clothes: { label: T("कपड़े और परिधान", "Clothes"), goods: true, food: false },
  kit: { label: T("संस्कार और पूजन किट", "Ceremony kits"), goods: true, food: false },
  tent: { label: T("टेंट और सजावट", "Tent and decoration"), goods: false, food: false },
  catering: { label: T("कैटरिंग और हलवाई", "Catering"), goods: false, food: true },
  band: { label: T("बैंड, साउंड और लाइट", "Band, sound and lights"), goods: false, food: false },
  photo: { label: T("फोटो और वीडियो", "Photography and video"), goods: false, food: false },
  travel: { label: T("वाहन और यात्रा", "Vehicles and travel"), goods: false, food: false },
  last: { label: T("अंतिम यात्रा सेवा", "Last-rites services"), goods: false, food: false },
};
export type Cat = keyof typeof CATS;
export const isCat = (v: unknown): v is Cat => typeof v === "string" && Object.hasOwn(CATS, v);
export const GOODS = (Object.keys(CATS) as Cat[]).filter((c) => CATS[c].goods);
// How much less than the open market, in whole percent, rounded down so it is never overstated.
export const saving = (market: number, price: number) => Math.floor(((market - price) * 100) / market);
export type Good = { id: string; name: string; unit: string; price: number; market: number; photo: string | null };
export const MAX_QTY = 5000;
