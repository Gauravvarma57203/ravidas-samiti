import type { Staff } from "./auth";
import { CATS, isCat, MAX_QTY, type Cat } from "./cats";
import { cleanPhone } from "./contact";
import { db } from "./db";
import { scope } from "./family";
import type { Answers } from "./forms";
import { newRef } from "./limit";
import { isId } from "./listings";
import { tradeSetting } from "./setting";

const TODAY = "(now() at time zone 'Asia/Kolkata')::date", DAY = "'YYYY-MM-DD'";
// The Verified Partner badge. A partner is on the website only while the form is approved, the year is running, the licence is valid and the family is verified.
export const LIVE = `l.kind = 'partner' and l.status = 'approved' and not l.closed and f.status = 'approved' and not p.barred and p.badge_until >= ${TODAY} and coalesce(nullif(l.data->>'until',''), '9999') >= to_char(${TODAY},${DAY})`;
const FROM = "from partner p join listing l on l.id = p.listing_id join family f on f.id = l.family_id";
const SCORE = "(select coalesce(round(avg(stars),1),0)::float from trade_order o where o.listing_id = l.id and o.stars is not null) as score, (select count(*)::int from trade_order o where o.listing_id = l.id and o.stars is not null) as votes";
const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

export type Partner = { id: string; ref: string; family_id: string; data: Answers; score: number; votes: number; since: string };
const PCOLS = `l.id, l.ref, l.family_id, l.data, ${SCORE}, to_char(p.since at time zone 'Asia/Kolkata',${DAY}) as since`;
export async function publicPartners(q: { cat: string; find: string }, page = 1, size = 30) {
  const args: unknown[] = [], and: string[] = [];
  if (isCat(q.cat)) { args.push(q.cat); and.push(`and l.data->>'cat' = $${args.length}`); }
  if (q.find) { args.push(like(q.find)); const n = args.length; and.push(`and (l.data->>'name' ilike $${n} or l.data->>'city' ilike $${n} or l.data->>'serve' ilike $${n} or l.data->>'about' ilike $${n} or l.data->>'district' ilike $${n})`); }
  return (await db.query<Partner>(`select ${PCOLS} ${FROM} where ${LIVE} ${and.join(" ")} order by lower(l.data->>'name'), l.id limit ${size + 1} offset ${(page - 1) * size}`, args)).rows;
}
export const publicPartner = async (id: string) => (isId(id) ? ((await db.query<Partner>(`select ${PCOLS} ${FROM} where l.id = $1 and ${LIVE}`, [id])).rows[0] ?? null) : null);
export const reviews = async (id: string) => (await db.query<{ id: string; stars: number; review: string; city: string; at: string }>(`select id, stars, review, city, to_char(done_at at time zone 'Asia/Kolkata',${DAY}) as at from trade_order where listing_id = $1 and stars is not null and review <> '' order by id desc limit 30`, [id])).rows;

// ---- Rate card ----
export type Item = { id: string; listing_id: string; name_hi: string; name_en: string; unit: string; market: number; price: number; next_market: number | null; next_price: number | null; status: "new" | "approved" | "returned"; note: string; available: boolean; photo_id: string | null };
const ICOLS = "i.id, i.listing_id, i.name_hi, i.name_en, i.unit, i.market, i.price, i.next_market, i.next_price, i.status, i.note, i.available, i.photo_id";
export const itemsOf = async (id: string) => (await db.query<Item>(`select ${ICOLS} from item i where i.listing_id = $1 order by i.id`, [id])).rows;
export const onSale = async (id: string) => (await db.query<Item>(`select ${ICOLS} from item i where i.listing_id = $1 and i.status = 'approved' and i.available order by i.id`, [id])).rows;
export type Shelf = Item & { firm: string; city: string; cat: Cat };
export async function shelf(q: { cat: string; find: string }, page: number, size = 24) {
  const cats = isCat(q.cat) && CATS[q.cat].goods ? [q.cat] : (Object.keys(CATS) as Cat[]).filter((c) => CATS[c].goods), args: unknown[] = [cats];
  if (q.find) args.push(like(q.find));
  return (await db.query<Shelf>(`select ${ICOLS}, l.data->>'name' as firm, l.data->>'city' as city, l.data->>'cat' as cat ${FROM} join item i on i.listing_id = l.id where ${LIVE} and i.status = 'approved' and i.available and l.data->>'cat' = any($1) ${q.find ? "and (i.name_hi ilike $2 or i.name_en ilike $2 or l.data->>'name' ilike $2 or l.data->>'city' ilike $2)" : ""} order by i.id desc limit ${size + 1} offset ${(page - 1) * size}`, args)).rows;
}
export const MAX_ITEMS = 200, MAX_PRICE = 10_000_000;
export const cheapEnough = (market: number, price: number, min: number) => (market - price) * 100 >= min * market;
type Rate = { market: number; price: number };
export type NewItem = Rate & { name_hi: string; name_en: string; unit: string; photo: string | null };
export async function saveItem(listing: string, id: string | null, n: NewItem): Promise<boolean> {
  if (id) return !!(await db.query("update item set name_hi = $3, name_en = $4, unit = $5, market = $6, price = $7, photo_id = coalesce($8, photo_id), status = 'new', note = '' where id = $1 and listing_id = $2 and status <> 'approved'", [id, listing, n.name_hi, n.name_en, n.unit, n.market, n.price, n.photo])).rowCount;
  return !!(await db.query(`insert into item (listing_id, name_hi, name_en, unit, market, price, photo_id) select $1,$2,$3,$4,$5,$6,$7 where (select count(*) from item where listing_id = $1) < ${MAX_ITEMS}`, [listing, n.name_hi, n.name_en, n.unit, n.market, n.price, n.photo])).rowCount;
}
// A new price waits for the samiti. Until then the approved price stays.
export const askPrice = async (listing: string, id: string, r: Rate) => !!(await db.query("update item set next_market = $3, next_price = $4, note = '' where id = $1 and listing_id = $2 and status = 'approved'", [id, listing, r.market, r.price])).rowCount;
export const setStock = (listing: string, id: string, yes: boolean) => db.query("update item set available = $3 where id = $1 and listing_id = $2", [id, listing, yes]);
export const dropItem = (listing: string, id: string) => db.query("delete from item where id = $1 and listing_id = $2", [id, listing]);
// Only the national committee approves rates. The prices on its screen are sent back, so it cannot approve a price it has not seen.
export async function judgeItem(id: string, yes: boolean, note: string, seen: Rate) {
  const now = "coalesce(next_market, market) = $2 and coalesce(next_price, price) = $3 and (status = 'new' or next_price is not null)";
  const r = yes ? await db.query<{ id: string }>(`update item set market = $2, price = $3, next_market = null, next_price = null, status = 'approved', note = '' where id = $1 and ${now} returning listing_id as id`, [id, seen.market, seen.price])
    : await db.query<{ id: string }>(`update item set status = case when status = 'new' then 'returned' else status end, next_market = null, next_price = null, note = $4 where id = $1 and ${now} returning listing_id as id`, [id, seen.market, seen.price, note]);
  return r.rows[0]?.id ?? null;
}

// ---- Orders. The customer pays the partner directly; the website only keeps the record. ----
export type Line = { name_hi: string; name_en: string; unit: string; qty: number; price: number; market: number };
export type Order = { id: string; ref: string; at: string; listing_id: string | null; partner: string; bundle: string | null; package: string; name: string; phone: string; address: string; city: string; day: string; words: string; lines: Line[]; total: number; status: "new" | "accepted" | "done" | "refused" | "cancelled"; note: string; share: number; stars: number | null; review: string; complaint: string; cstate: "" | "open" | "upheld" | "dismissed"; canswer: string; pphone: string | null };
export const OSTATUS = { new: { hi: "पार्टनर के उत्तर की प्रतीक्षा", en: "Waiting for the partner's answer" }, accepted: { hi: "पार्टनर ने स्वीकार किया", en: "Accepted by the partner" }, done: { hi: "काम पूरा हुआ", en: "Completed" }, refused: { hi: "पार्टनर ने मना किया", en: "Declined by the partner" }, cancelled: { hi: "ग्राहक ने रद्द किया", en: "Cancelled by the customer" } };
const OCOLS = `o.id, o.ref, to_char(o.created_at at time zone 'Asia/Kolkata',${DAY}) as at, o.listing_id, o.partner, o.bundle, o.package, o.name, o.phone, o.address, o.city, to_char(o.day,${DAY}) as day, o.words, o.lines, o.total, o.status, o.note, o.share, o.stars, o.review, o.complaint, o.cstate, o.canswer, (select l.data->>'phone' from listing l where l.id = o.listing_id) as pphone`;
export type Placed = "ok" | "closed" | "changed" | "much" | "own";
const MAX_TOTAL = 100_000_000;
type Want = { item: string; qty: number }[];

async function place(family: string, partners: { id: string; name: string; lines: Line[] }[], v: Answers, lang: string, pack = "") {
  const c = await db.connect();
  try {
    await c.query("begin");
    const { rows: [b] } = await c.query("select gen_random_uuid() as id");
    for (const p of partners) await c.query("insert into trade_order (ref, listing_id, partner, family_id, bundle, package, name, phone, address, city, day, words, lines, total, lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)",
      [newRef(8), p.id, p.name, family, pack ? b.id : null, pack, v.name, cleanPhone(v.phone), v.address, v.city, v.day, v.words, JSON.stringify(p.lines), p.lines.reduce((n, x) => n + x.qty * x.price, 0), lang]);
    await c.query("commit");
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
const line = (i: Item, qty: number): Line => ({ name_hi: i.name_hi, name_en: i.name_en, unit: i.unit, qty, price: i.price, market: i.market });
// seen: the total the customer saw. If a price changed in the meantime, they are asked to look again.
export async function order(family: string, partner: string, want: Want, seen: number, v: Answers, lang: string): Promise<Placed> {
  const p = await publicPartner(partner);
  if (!p || !(await tradeSetting()).open) return "closed";
  if (p.family_id === family) return "own";
  const items = await onSale(p.id), lines = want.map((w) => { const i = items.find((x) => x.id === w.item); return i && Number.isInteger(w.qty) && w.qty > 0 && w.qty <= MAX_QTY ? line(i, w.qty) : null; });
  if (!lines.length || lines.some((x) => !x) || new Set(want.map((w) => w.item)).size !== want.length) return "changed";
  const total = lines.reduce((n, x) => n + x!.qty * x!.price, 0);
  if (total > MAX_TOTAL) return "much";
  if (total !== seen) return "changed";
  await place(family, [{ id: p.id, name: p.data.name, lines: lines as Line[] }], v, lang);
  return "ok";
}

// ---- Wedding packages: made by the national committee from approved rates ----
export type Package = { id: string; name_hi: string; name_en: string; state: string; district: string; guests: number; max_guests: number; body_hi: string; body_en: string; open: boolean; photo_id: string | null };
export type PackageItem = Item & { qty: number; per_guest: boolean; firm: string; cat: Cat; live: boolean; family_id: string };
export const packages = async (all = false) => (await db.query<Package>(`select * from package ${all ? "" : "where open"} order by district, guests, id`)).rows;
export const packageById = async (id: string) => (isId(id) ? ((await db.query<Package>("select * from package where id = $1", [id])).rows[0] ?? null) : null);
export const packageItems = async (id: string) => (await db.query<PackageItem>(`select ${ICOLS}, x.qty, x.per_guest, l.data->>'name' as firm, l.data->>'cat' as cat, l.family_id, (${LIVE} and i.status = 'approved' and i.available) as live from package_item x join item i on i.id = x.item_id join listing l on l.id = i.listing_id join partner p on p.listing_id = l.id join family f on f.id = l.family_id where x.package_id = $1 order by l.data->>'cat', i.id`, [id])).rows;
export const priced = (list: { price: number; market: number; qty: number; per_guest: boolean }[], guests: number) => list.reduce((s, x) => { const q = x.per_guest ? x.qty * guests : x.qty; return { price: s.price + q * x.price, market: s.market + q * x.market }; }, { price: 0, market: 0 });
// A package is offered only while every partner in it is still available.
export const offered = (list: PackageItem[]) => list.length > 0 && list.every((x) => x.live);
export async function orderPackage(family: string, id: string, guests: number, seen: number, v: Answers, lang: string): Promise<Placed> {
  const p = await packageById(id), list = p ? await packageItems(p.id) : [];
  if (!p?.open || !offered(list) || !(await tradeSetting()).open) return "closed";
  if (!Number.isInteger(guests) || guests < p.guests || guests > p.max_guests) return "changed";
  if (list.some((x) => x.family_id === family)) return "own";
  const total = priced(list, guests).price;
  if (total > MAX_TOTAL) return "much";
  if (total !== seen) return "changed";
  await place(family, [...new Set(list.map((x) => x.listing_id))].map((l) => { const own = list.filter((x) => x.listing_id === l); return { id: l, name: own[0].firm, lines: own.map((x) => line(x, x.per_guest ? x.qty * guests : x.qty)) }; }), v, lang, `${p.name_hi}, ${guests} मेहमान`);
  return "ok";
}

export const familyOrders = async (family: string) => (await db.query<Order>(`select ${OCOLS} from trade_order o where o.family_id = $1 order by o.id desc limit 200`, [family])).rows;
export const partnerOrders = async (listing: string) => (await db.query<Order>(`select ${OCOLS} from trade_order o where o.listing_id = $1 order by o.status in ('new','accepted') desc, o.id desc limit 300`, [listing])).rows;
// Finishing an order fixes the partner's welfare share at today's rate. Either side can say the work is done.
const DONE = "status = 'done', done_at = now(), share = round(o.total * $3::numeric / 100)::int";
export async function partnerStep(listing: string, id: string, what: string, note: string) {
  if (!isId(id)) return false;
  if (what === "accept") return !!(await db.query("update trade_order set status = 'accepted' where id = $1 and listing_id = $2 and status = 'new'", [id, listing])).rowCount;
  if (what === "refuse") return !!(await db.query("update trade_order set status = 'refused', note = $3 where id = $1 and listing_id = $2 and status in ('new','accepted')", [id, listing, note])).rowCount;
  if (what === "done") return !!(await db.query(`update trade_order o set ${DONE} where id = $1 and listing_id = $2 and status = 'accepted' and day <= ${TODAY}`, [id, listing, (await tradeSetting()).share])).rowCount;
  return false;
}
export async function customerStep(family: string, id: string, what: string, v: { stars: number; text: string }) {
  if (!isId(id)) return false;
  if (what === "cancel") return !!(await db.query("update trade_order set status = 'cancelled' where id = $1 and family_id = $2 and status in ('new','accepted')", [id, family])).rowCount;
  if (what === "done") return !!(await db.query(`update trade_order o set ${DONE} where id = $1 and family_id = $2 and status = 'accepted' and day <= ${TODAY}`, [id, family, (await tradeSetting()).share])).rowCount;
  if (what === "rate") return !!(await db.query("update trade_order set stars = $3, review = $4 where id = $1 and family_id = $2 and status = 'done' and stars is null", [id, family, v.stars, v.text])).rowCount;
  if (what === "complain") return !!(await db.query("update trade_order set complaint = $3, cstate = 'open' where id = $1 and family_id = $2 and status <> 'cancelled' and cstate = ''", [id, family, v.text])).rowCount;
  return false;
}
// The papers and the record of a partner stay while work, money or a ban is open.
export const heldBack = async (listing: string) => !!(await db.query(`select 1 from partner p where p.listing_id = $1 and (p.barred or exists (select 1 from trade_order o where o.listing_id = $1 and (o.status in ('new','accepted') or o.cstate = 'open')))`, [listing])).rowCount;

// ---- Samiti ----
export type StaffPartner = Partner & { city: string; district: string; state: string; fphone: string; status: string; closed: boolean; fee_free: boolean; badge_until: string; badge_note: string; barred: boolean; barred_why: string; live: boolean; waiting: number; upheld: number; open: number; total: number };
const SCOLS = `${PCOLS}, f.city, f.district, f.state, coalesce(f.phone,'') as fphone, l.status, l.closed, l.fee_free, to_char(p.badge_until,${DAY}) as badge_until, p.badge_note, p.barred, p.barred_why, (${LIVE}) as live,
  (select count(*)::int from item i where i.listing_id = l.id and (i.status = 'new' or i.next_price is not null)) as waiting, (select count(*)::int from trade_order o where o.listing_id = l.id and o.cstate = 'upheld') as upheld, (select count(*)::int from trade_order o where o.listing_id = l.id and o.cstate = 'open') as open, (select coalesce(sum(o.total),0)::float from trade_order o where o.listing_id = l.id and o.status = 'done') as total`;
export async function staffPartners(who: Staff) { const w = scope(who); return (await db.query<StaffPartner>(`select ${SCOLS} ${FROM} where ${w.sql} order by p.barred, lower(l.data->>'name') limit 1000`, w.args)).rows; }
export async function staffPartner(who: Staff, id: string) {
  if (!isId(id) || who.role === "ward") return null;
  const w = scope(who, 2);
  return (await db.query<StaffPartner>(`select ${SCOLS} ${FROM} where l.id = $1 and ${w.sql}`, [id, ...w.args])).rows[0] ?? null;
}
export const setBar = (id: string, yes: boolean, why: string) => db.query("update partner set barred = $2, barred_why = $3 where listing_id = $1", [id, yes, why]);
export const renewBadge = (id: string) => db.query(`update partner set badge_until = greatest(badge_until, ${TODAY}) + interval '1 year' where listing_id = $1 and badge_until <= ${TODAY} + 60`, [id]);
export const setNote = (id: string, note: string) => db.query("update partner set badge_note = $2 where listing_id = $1", [id, note]);
export const judgeComplaint = async (listing: string, id: string, yes: boolean, answer: string) => !!(await db.query("update trade_order set cstate = $3, canswer = $4 where id = $1 and listing_id = $2 and cstate = 'open'", [id, listing, yes ? "upheld" : "dismissed", answer])).rowCount;
export const hideReview = (listing: string, id: string) => db.query("update trade_order set review = '' where id = $1 and listing_id = $2", [id, listing]);
export const forPackages = async () => (await db.query<Shelf>(`select ${ICOLS}, l.data->>'name' as firm, l.data->>'city' as city, l.data->>'cat' as cat ${FROM} join item i on i.listing_id = l.id where ${LIVE} and i.status = 'approved' order by l.data->>'cat', firm, i.id limit 1000`)).rows;
export const ownState = async (listing: string) => (await db.query<{ live: boolean; barred: boolean; barred_why: string; badge_until: string; upheld: number }>(`select (${LIVE}) as live, p.barred, p.barred_why, to_char(p.badge_until,${DAY}) as badge_until, (select count(*)::int from trade_order o where o.listing_id = l.id and o.cstate = 'upheld') as upheld ${FROM} where l.id = $1`, [listing])).rows[0] ?? null;
