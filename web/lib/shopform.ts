import { get, whole } from "./adminform";
import { db } from "./db";
import { toWebp } from "./images";

// A photo from a form. Returns null when none was chosen and false when it could not be read.
export async function photoFrom(f: FormData): Promise<string | null | false> {
  const file = f.get("photo");
  if (!(file instanceof File) || !file.size) return null;
  const out = await toWebp(file, 1400);
  if (!out) return false;
  return (await db.query("insert into photo (bytes, width, height, caption_hi, caption_en, link, gallery) values ($1,$2,$3,'','','',false) returning id", [out.data, out.info.width, out.info.height])).rows[0].id;
}
export const dropPhoto = (id: string | null) => (id ? db.query("delete from photo where id = $1 and not gallery", [id]) : null);
export const rate = (f: FormData, max: number) => { const market = whole(f, "market", 1, max), price = whole(f, "price", 1, max); return market === null || price === null ? null : { market, price }; };
export const itemText = (f: FormData) => ({ name_hi: get(f, "name_hi", 100), name_en: get(f, "name_en", 100), unit: get(f, "unit", 40) });
