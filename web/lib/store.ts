import { db } from "./db";
import type { Lang, Text } from "./content";
import { PAGES } from "./pages";

export type Post = { id: string; kind: "news" | "event" | "story" | "achiever"; title_hi: string; title_en: string; body_hi: string; body_en: string; day: string; place_hi: string; place_en: string; photo_id: string | null; published: boolean; reg: string; seats: number | null; reg_until: string | null; day_to: string | null; fare: number };
export type Photo = { id: string; caption_hi: string; caption_en: string; link: string; gallery: boolean; width: number; height: number };
export type Bearer = { id: string; level: string; area_hi: string; area_en: string; name_hi: string; name_en: string; post_hi: string; post_en: string; phone: string; sort: number; photo_id: string | null };
export type Doc = { id: string; kind: "bye-laws" | "magazine" | "audit"; title_hi: string; title_en: string; size: number };

// Public pages must still open if the database is down, so a failed read gives an empty list.
export async function rows<T>(sql: string, args: unknown[] = []): Promise<T[]> {
  try {
    return (await db.query(sql, args)).rows as T[];
  } catch (e) {
    console.error("database read failed:", (e as Error).message);
    return [];
  }
}

export const POST = "id, kind, title_hi, title_en, body_hi, body_en, to_char(day,'YYYY-MM-DD') as day, place_hi, place_en, photo_id, published, reg, seats, to_char(reg_until,'YYYY-MM-DD') as reg_until, to_char(day_to,'YYYY-MM-DD') as day_to, fare";
const TODAY = "(now() at time zone 'Asia/Kolkata')::date";
export const allPosts = () => rows<Post>(`select ${POST} from post order by day desc, id desc`);
export const news = (n = 100) => rows<Post>(`select ${POST} from post where published and kind = 'news' order by day desc, id desc limit $1`, [n]);
export const upcoming = (n = 100) => rows<Post>(`select ${POST} from post where published and kind = 'event' and day >= ${TODAY} order by day, id limit $1`, [n]);
export const journeys = () => rows<Post>(`select ${POST} from post where published and kind = 'event' and reg = 'yatra' and coalesce(day_to, day) >= ${TODAY} order by day, id limit 100`);
export const past = () => rows<Post>(`select ${POST} from post where published and kind = 'event' and day < ${TODAY} order by day desc, id desc limit 50`);
export const honours = (kind: "story" | "achiever") => rows<Post>(`select ${POST} from post where published and kind = $1 order by day desc, id desc limit 200`, [kind]);
export const photos = (galleryOnly = true) => rows<Photo>(`select id, caption_hi, caption_en, link, gallery, width, height from photo ${galleryOnly ? "where gallery" : ""} order by id desc`);
export const bearers = (level?: string) => rows<Bearer>(`select id, level, area_hi, area_en, name_hi, name_en, post_hi, post_en, phone, sort, photo_id from bearer where $1::text is null or level = $1 order by level, area_hi, sort, id`, [level ?? null]);
export const docs = (kind?: string) => rows<Doc>("select id, kind, title_hi, title_en, length(bytes) as size from doc where $1::text is null or kind = $1 order by id desc", [kind ?? null]);

export async function pageText(slug: string): Promise<{ text: Text; draft: boolean } | null> {
  const [saved] = await rows<Text>("select hi, en from page_text where slug = $1", [slug]);
  if (saved) return { text: { hi: saved.hi, en: saved.en || saved.hi }, draft: false };
  return PAGES[slug] ? { text: PAGES[slug], draft: true } : null;
}

// English is optional in the admin, so fall back to Hindi.
export const pick = <K extends string>(row: Record<`${K}_hi` | `${K}_en`, string>, key: K, lang: Lang) => (lang === "en" && row[`${key}_en`]) || row[`${key}_hi`];
export const showDay = (day: string, lang: Lang) => new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
export const daySpan = (from: string, to: string | null, lang: Lang) => (to && to > from ? `${showDay(from, lang)} ${lang === "hi" ? "से" : "to"} ${showDay(to, lang)}` : showDay(from, lang));
