import { headers } from "next/headers";
import QRCode from "qrcode";
import { areaName } from "./areas";
import type { Lang } from "./content";
import { db } from "./db";

// `qr` is one string of 0s and 1s per row. `sample` is true until SITE_URL is set to the real address.
export type CardData = { id: string; name: string; ref: string; place: string; qr: string[]; sample: boolean };

// Who holds a card: checked adults of a family that is verified now. The scan page uses the same rule.
const VALID = "f.status = 'approved' and m.seen and extract(year from age((now() at time zone 'Asia/Kolkata')::date, m.dob)) >= 18";
const where = (district: string, state: string, lang: Lang) => [...new Set([areaName(district, lang), areaName(state, lang)])].join(", ");

export async function cardsFor(family: string, lang: Lang): Promise<CardData[]> {
  const { rows } = await db.query(`select m.id, m.name, m.card_token as token, f.ref, f.district, f.state from family_member m join family f on f.id = m.family_id where f.id = $1 and ${VALID} order by m.relation <> 'self', m.id`, [family]);
  const site = process.env.SITE_URL?.replace(/\/+$/, ""), h = await headers();
  const base = site || `${h.get("x-forwarded-proto") === "https" ? "https" : "http"}://${h.get("host")}`;
  return rows.map((r) => {
    const { modules } = QRCode.create(`${base}/${lang}/card/${r.token.replaceAll("-", "")}`, { errorCorrectionLevel: "M" });
    const qr = Array.from({ length: modules.size }, (_, y) => Array.from({ length: modules.size }, (_, x) => (modules.get(y, x) ? "1" : "0")).join(""));
    return { id: r.id, name: r.name, ref: r.ref, place: where(r.district, r.state, lang), qr, sample: !site };
  });
}
export async function checkCard(token: string, lang: Lang) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const { rows: [r] } = await db.query(`select m.name, f.ref, f.district, f.state from family_member m join family f on f.id = m.family_id where m.card_token = $1::uuid and ${VALID}`, [token]);
  return r ? { name: r.name as string, ref: r.ref as string, place: where(r.district, r.state, lang) } : null;
}
