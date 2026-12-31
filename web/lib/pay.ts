import type { PoolClient } from "pg";
import type { Staff } from "./auth";
import { indiaToday } from "./census";
import { cleanPhone } from "./contact";
import type { Lang } from "./content";
import { db } from "./db";
import { cancelLink, createLink, GatewayError, lookLink, lookRefund, mode, sendRefund, testing } from "./gateway";
import { newRef } from "./limit";
import { site } from "./qr";
import { PURPOSES, yearOf, type How, type Purpose } from "./rupees";
import { setting, tradeSetting } from "./setting";

export type Line = { hi: string; en: string; amount: number };
export type Payment = { id: string; token: string; purpose: Purpose; item: string | null; about: string; family_id: string | null; name: string; phone: string; email: string; place: string; pan: string; amount: number; lines: Line[]; status: "created" | "paid" | "expired"; test: boolean; how: How; method: string; reference: string; link_id: string | null; link_url: string | null; gateway_id: string | null; paid: string | null; receipt_year: string; receipt_no: number; taken_by: string; lang: Lang; made: string; back: number };
// back: money returned or on its way back. A refund that failed does not count.
const BACK = "coalesce((select sum(r.amount) from refund r where r.payment_id = p.id and r.status <> 'failed'),0)::int";
const COLS = `p.id, replace(p.token::text,'-','') as token, p.purpose, p.item, p.about, p.family_id, p.name, p.phone, p.email, p.place, p.pan, p.amount, p.lines, p.status, p.test, p.how, p.method, p.reference, p.link_id, p.link_url, p.gateway_id, to_char(p.paid_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as paid, p.receipt_year, p.receipt_no, p.taken_by, p.lang, to_char(p.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as made, ${BACK} as back`;
const one = async (where: string, args: unknown[]) => (await db.query<Payment>(`select ${COLS} from payment p where ${where}`, args)).rows[0] ?? null;
const isId = (v: string) => /^\d{1,15}$/.test(v);
export const paymentByToken = async (t: string) => (/^[0-9a-f]{32}$/.test(t) ? one("p.token = $1::uuid", [t]) : null);
export const paymentById = async (id: string) => (isId(id) ? one("p.id = $1", [id]) : null);
export const log = (c: Pick<PoolClient, "query">, id: string | null, actor: string, action: string, note = "") => c.query("insert into money_log (payment_id, actor, action, note) values ($1,$2,$3,$4)", [id, actor, action, note]);

async function inside<T>(work: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try { await c.query("begin"); const r = await work(c); await c.query("commit"); return r; }
  catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}

// ---- What is owed. The amount always comes from here, never from the visitor's browser. ----
export type Bill = { purpose: Purpose; item: string; about: string; total: number; paid: number; due: number; lines: Line[]; name: string; phone: string; place: string; family_id: string | null };
export const SANSKAR_TOTAL = "(case when b.free = 'yes' then 0 else b.dakshina + b.kit + b.travel end)";
const SQL: Record<Exclude<Purpose, "donation">, string> = {
  membership: "select id as family_id, coalesce((select name from family_member m where m.family_id = f.id and m.relation = 'self' limit 1),'') as name, coalesce(phone,'') as phone, city as place from family f where id = $1 and status = 'approved'",
  match: "select l.family_id, m.name, coalesce(f.phone,'') as phone, f.city as place from listing l join family_member m on m.id = l.member_id join family f on f.id = l.family_id where l.id = $1 and l.kind = 'match' and not l.fee_free and f.status = 'approved'",
  wedding: "select null as family_id, e.name, e.phone, '' as place, p.title_hi, p.title_en from event_entry e join post p on p.id = e.post_id where e.id = $1 and p.reg = 'wedding' and e.status in ('ok','waiting') and not e.fee_free",
  sanskar: `select b.family_id, b.name, b.phone, b.city as place, b.ref, s.name_hi, s.name_en, b.dakshina, b.kit, b.travel, ${SANSKAR_TOTAL} as total from sanskar b join service s on s.id = b.service_id where b.id = $1 and b.status in ('confirmed','done')`,
  hall: "select b.family_id, b.name, b.phone, '' as place, b.ref, b.rent, h.name_hi, coalesce(nullif(h.name_en,''), h.name_hi) as name_en, to_char(b.day_from,'DD-MM-YYYY') as a, to_char(b.day_to,'DD-MM-YYYY') as z from hall_booking b join hall h on h.id = b.hall_id where b.id = $1 and b.status = 'confirmed' and not b.closed",
  yatra: "select null as family_id, e.name, e.phone, '' as place, p.title_hi, p.title_en, e.people, p.fare from event_entry e join post p on p.id = e.post_id where e.id = $1 and p.reg = 'yatra' and e.status = 'ok' and not e.fee_free",
  affiliation: "select l.family_id, l.data->>'name' as name, coalesce(f.phone,'') as phone, f.city as place from partner p join listing l on l.id = p.listing_id join family f on f.id = l.family_id where l.id = $1 and l.kind = 'partner' and not l.fee_free and not p.barred",
  share: "select l.family_id, l.data->>'name' as name, coalesce(f.phone,'') as phone, f.city as place, (select coalesce(sum(share),0)::int from trade_order o where o.listing_id = l.id and o.status = 'done') as owed from listing l join family f on f.id = l.family_id where l.id = $1 and l.kind = 'partner'",
  election: "select c.family_id, c.name, c.phone, c.city as place, e.title_hi, e.title_en, e.fee, t.name_hi, t.name_en from candidate c join election e on e.id = c.election_id join election_post t on t.id = c.post_id where c.id = $1 and c.status in ('new','accepted')",
};
export async function bill(purpose: Purpose, item: string, c: Pick<PoolClient, "query"> = db): Promise<Bill | null> {
  if (purpose === "donation" || !isId(item)) return null;
  const { rows: [r] } = await c.query(SQL[purpose], [item]);
  if (!r) return null;
  const line = (amount: number, hi: string, en: string): Line => ({ hi, en, amount }), about = purpose === "membership" || purpose === "affiliation" ? yearOf(indiaToday()) : "";
  let lines: Line[];
  if (purpose === "sanskar") lines = r.total ? [line(r.dakshina, `${r.name_hi}: दक्षिणा`, `${r.name_en}: dakshina`), line(r.kit, "पूजन सामग्री किट", "Kit of materials"), line(r.travel, "आचार्य का यात्रा व्यय", "Acharya's travel cost")].filter((x) => x.amount) : [];
  else if (purpose === "hall") { const span = r.a === r.z ? r.a : `${r.a} - ${r.z}`; lines = r.rent ? [line(r.rent, `${r.name_hi}, ${span}`, `${r.name_en}, ${span}`)] : []; }
  else if (purpose === "yatra") lines = r.fare ? [line(r.fare * r.people, `${r.title_hi}: ${r.people} यात्री`, `${r.title_en || r.title_hi}: ${r.people} ${r.people === 1 ? "traveller" : "travellers"}`)] : [];
  else if (purpose === "election") lines = r.fee ? [line(r.fee, `नामांकन शुल्क: ${r.title_hi}, ${r.name_hi}`, `Nomination fee: ${r.title_en || r.title_hi}, ${r.name_en || r.name_hi}`)] : [];
  else if (purpose === "share") lines = r.owed ? [line(r.owed, "पूरे हुए काम पर कल्याण कोष अंशदान", "Welfare fund share on completed orders")] : [];
  else if (purpose === "affiliation") { const { fee } = await tradeSetting(); lines = fee ? [line(fee, `${PURPOSES.affiliation.hi}, ${about}`, `${PURPOSES.affiliation.en}, ${about}`)] : []; }
  else {
    const s = await setting(), fee = s[purpose], T = PURPOSES[purpose];
    lines = fee ? [purpose === "membership" ? line(fee, `${T.hi}, ${about}`, `${T.en}, ${about}`) : purpose === "match" ? line(fee, `${T.hi}, एक बार`, `${T.en}, one time`) : line(fee, `${T.hi}: ${r.title_hi}`, `${T.en}: ${r.title_en || r.title_hi}`)] : [];
  }
  const total = lines.reduce((n, x) => n + x.amount, 0), { rows: [q] } = await c.query(`select coalesce(sum(p.amount - ${BACK}),0)::int as paid from payment p where p.purpose = $1 and p.item = $2 and p.about = $3 and p.status = 'paid' and (not p.test or $4)`, [purpose, item, about, testing()]);
  const due = Math.max(total - q.paid, 0);
  if (q.paid > 0 && due > 0) lines.push(line(-q.paid, "पहले जमा", "Paid earlier"));
  return { purpose, item, about, total, paid: q.paid, due, lines, name: r.name, phone: r.phone, place: r.place, family_id: r.family_id };
}

// ---- Receipts ----
// The counter row is locked until the payment is saved, so numbers have no gaps and no repeats.
async function nextReceipt(c: PoolClient, test: boolean) {
  const year = yearOf(indiaToday());
  const { rows: [r] } = await c.query("insert into receipt_counter as r (year, test, last) values ($1,$2,1) on conflict (year, test) do update set last = r.last + 1 returning last", [year, test]);
  return [year, r.last as number] as const;
}
// The one way an online payment becomes paid. Running it twice changes nothing.
export const settle = (id: string, got: { payment: string; method: string; amount: number }) => inside(async (c) => {
  const { rows: [p] } = await c.query("select status, amount, test from payment where id = $1 for update", [id]);
  if (!p || p.status === "paid") return !!p;
  if (p.amount !== got.amount) { await log(c, id, "वेबसाइट", "राशि मेल नहीं खाती", `${got.amount} मिले, ${p.amount} होने थे. ${got.payment}`); return false; }
  const [year, no] = await nextReceipt(c, p.test);
  await c.query("update payment set status = 'paid', paid_at = now(), gateway_id = $2, method = $3, receipt_year = $4, receipt_no = $5 where id = $1", [id, got.payment, got.method.slice(0, 40), year, no]);
  await log(c, id, "वेबसाइट", "ऑनलाइन भुगतान मिला", got.payment);
  return true;
});
// Asks the payment company what happened to this link and records it.
export async function sync(p: Pick<Payment, "id" | "link_id" | "status">) {
  if (p.status === "paid" || !p.link_id) return;
  const r = await lookLink(p.link_id);
  if (r.state === "paid") await settle(p.id, r);
  else if (r.state === "dead") await db.query("update payment set status = 'expired' where id = $1 and status = 'created'", [p.id]);
}
// Closes an unpaid link, for example when the amount changed. If it was paid in the meantime, that payment is recorded instead.
export async function closeOpen(purpose: Purpose, item: string) {
  for (const p of (await db.query<Payment>(`select ${COLS} from payment p where p.purpose = $1 and p.item = $2 and p.status = 'created'`, [purpose, item])).rows) {
    if (p.link_id) try { await cancelLink(p.link_id); } catch (e) { if (!(e instanceof GatewayError)) throw e; await sync(p); }
    await db.query("update payment set status = 'expired' where id = $1 and status = 'created'", [p.id]);
  }
}

// ---- Paying online ----
export async function onlineOpen() { return mode() !== "off" && (await setting()).online; }
type New = { purpose: Purpose; item: string | null; about: string; amount: number; lines: Line[]; name: string; phone: string; email?: string; place: string; pan?: string; family_id: string | null; lang: string };
const insert = (c: Pick<PoolClient, "query">, n: New, how: How, test: boolean) => c.query<{ id: string }>("insert into payment (purpose,item,about,amount,lines,name,phone,email,place,pan,family_id,lang,how,test) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning id",
  [n.purpose, n.item, n.about, n.amount, JSON.stringify(n.lines), n.name, cleanPhone(n.phone) ?? n.phone, n.email ?? "", n.place, n.pan ?? "", n.family_id, n.lang, how, test]);
export async function startOnline(n: New): Promise<string> {
  const { rows: [r] } = await insert(db, n, "online", testing());
  await makeLink(r.id);
  return (await paymentById(r.id))!.token;
}
// If the payment company does not answer, the payment stays open and its page offers another try.
export async function makeLink(id: string) {
  const p = await paymentById(id);
  if (!p || p.status !== "created" || p.link_id) return;
  try {
    const r = await createLink({ token: p.token, amount: p.amount, name: p.name, phone: p.phone, email: p.email, what: PURPOSES[p.purpose].en, ref: `${p.id}-${newRef(8)}`, back: `${await site()}/${p.lang}/pay/${p.token}`, lang: p.lang });
    const done = await db.query("update payment set link_id = $2, link_url = $3 where id = $1 and link_id is null and status = 'created'", [id, r.id, r.url]);
    if (!done.rowCount && mode() !== "demo") await cancelLink(r.id).catch(() => {}); // someone pressed the button twice: keep only one link
  } catch (e) { if (!(e instanceof GatewayError)) throw e; console.error("payment link:", e.message); }
}
// Returns the payment's page, or null when nothing is owed.
export async function payBill(purpose: Purpose, item: string, lang: string): Promise<string | null> {
  const open = async () => one("p.purpose = $1 and p.item = $2 and p.status = 'created'", [purpose, item]), old = await open();
  if (old) await sync(old).catch((e) => { if (!(e instanceof GatewayError)) throw e; });
  const b = await bill(purpose, item);
  if (!b || !b.due) return null;
  const now = await open();
  if (now && now.amount === b.due && now.about === b.about && now.test === testing()) return now.token;
  if (now) await closeOpen(purpose, item);
  try { return await startOnline({ ...b, amount: b.due, lang }); }
  catch (e) { if ((e as { code?: string }).code !== "23505") throw e; return (await open())?.token ?? null; }
}

// ---- Paying at the office ----
export const CASH_MAX = 199_999; // the income-tax law does not allow ₹2 lakh or more in cash
export type Taken = { id: string } | "due" | "none";
// key: made when the form was opened, so pressing the button twice still gives one receipt.
export async function takeAtOffice(who: Staff, key: string, n: { how: How; reference: string; amount: number }, what: New | { purpose: Purpose; item: string }): Promise<Taken> {
  if ("item" in what && what.item) await closeOpen(what.purpose, what.item);
  return inside(async (c): Promise<Taken> => {
    await c.query("select pg_advisory_xact_lock(4171, hashtext($1))", [what.item ? `${what.purpose} ${what.item}` : key]);
    const { rows: [twice] } = await c.query("select id from payment where token = $1::uuid", [key]);
    if (twice) return { id: twice.id };
    let row: New;
    if (what.item) {
      const b = await bill(what.purpose, what.item, c);
      if (!b) return "none";
      if (n.amount > b.due) return "due";
      row = { ...b, amount: n.amount, lines: n.amount === b.due ? b.lines : [{ hi: `${PURPOSES[b.purpose].hi}: आंशिक भुगतान (कुल बाकी ${b.due})`, en: `${PURPOSES[b.purpose].en}: part payment (${b.due} was due)`, amount: n.amount }], lang: "hi" };
    } else row = what as New;
    const { rows: [p] } = await insert(c, row, n.how, false), [year, no] = await nextReceipt(c, false);
    await c.query("update payment set token = $2::uuid, status = 'paid', paid_at = now(), reference = $3, staff_id = $4, taken_by = $5, receipt_year = $6, receipt_no = $7 where id = $1", [p.id, key, n.reference, who.id, who.name, year, no]);
    await log(c, p.id, who.name, "कार्यालय में भुगतान लिया", n.reference);
    return { id: p.id };
  });
}

// ---- Refunds ----
export type Refund = { id: string; amount: number; reason: string; how: How; reference: string; status: "sent" | "done" | "failed"; at: string; actor: string; note: string; gateway_id: string | null };
export const refundsOf = async (id: string) => (await db.query<Refund>("select id, amount, reason, how, reference, status, to_char(at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at, actor, note, gateway_id from refund where payment_id = $1 order by id", [id])).rows;
export async function refund(who: Staff, id: string, key: string, r: { amount: number; reason: string; how: How; reference: string }): Promise<"ok" | "much" | "none"> {
  const made = await inside(async (c) => {
    const { rows: [p] } = await c.query("select amount, how from payment where id = $1 and status = 'paid' for update", [id]);
    if (!p || (r.how === "online" && p.how !== "online")) return "none";
    if ((await c.query("select 1 from refund where key = $1::uuid", [key])).rowCount) return "again";
    const { rows: [b] } = await c.query("select coalesce(sum(amount),0)::int as n from refund where payment_id = $1 and status <> 'failed'", [id]);
    if (r.amount > p.amount - b.n) return "much";
    const at = r.how !== "online", { rows: [x] } = await c.query("insert into refund (payment_id, amount, reason, how, reference, status, done_at, key, actor) values ($1,$2,$3,$4,$5,$6,case when $7 then now() end,$8::uuid,$9) returning id", [id, r.amount, r.reason, r.how, r.reference, at ? "done" : "sent", at, key, who.name]);
    await log(c, id, who.name, "रिफंड किया", `${r.amount}: ${r.reason}`);
    return { id: x.id as string };
  });
  if (made === "again") return "ok";
  if (typeof made === "string") return made as "much" | "none";
  if (r.how === "online") await pushRefund(made.id);
  return "ok";
}
// Sends an online refund, or asks how it is going. Safe to repeat.
export async function pushRefund(id: string) {
  const { rows: [r] } = await db.query("select r.amount, r.key, r.gateway_id, r.payment_id, p.gateway_id as payment from refund r join payment p on p.id = r.payment_id where r.id = $1 and r.status = 'sent' and r.how = 'online'", [id]);
  if (!r) return;
  try {
    const s = r.gateway_id ? await lookRefund(r.payment, r.gateway_id) : await sendRefund(r.payment, r.amount, r.key);
    await db.query("update refund set gateway_id = $2, status = $3, done_at = case when $3 = 'done' then now() end, note = '' where id = $1 and status = 'sent'", [id, s.id, s.status]);
  } catch (e) {
    if (!(e instanceof GatewayError)) throw e;
    await db.query("update refund set status = case when $3 and gateway_id is null then 'failed' else status end, note = $2 where id = $1 and status = 'sent'", [id, e.message, e.refused]);
  }
}
export async function refundByGateway(gid: string) {
  const { rows: [r] } = await db.query("select id from refund where gateway_id = $1", [gid]);
  if (r) await pushRefund(r.id);
}
export async function paymentByLink(link: string) { return one("p.link_id = $1", [link]); }

export const familyPayments = async (family: string) => (await db.query<Payment>(`select ${COLS} from payment p where p.family_id = $1 and p.status = 'paid' order by p.paid_at desc, p.id desc limit 500`, [family])).rows;

// ---- Accounts: national committee and main admin only ----
export const finance = (s: Staff) => s.role === "super" || s.role === "national";
export type Period = { from: string; to: string; purpose: string; how: string; find: string; test: boolean };
export const historyOf = async (id: string) => (await db.query<{ id: string; at: string; actor: string; action: string; note: string }>("select id, to_char(at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, actor, action, note from money_log where payment_id = $1 order by id desc", [id])).rows;
const day = (col: string) => `(${col} at time zone 'Asia/Kolkata')::date`;
export async function ledger(q: Period, limit: number) {
  const args: unknown[] = [q.from, q.to, q.test], w = [`p.status = 'paid' and ${day("p.paid_at")} between $1 and $2 and p.test = $3`];
  if (q.purpose) { args.push(q.purpose); w.push(`p.purpose = $${args.length}`); }
  if (q.how) { args.push(q.how); w.push(`p.how = $${args.length}`); }
  if (q.find) { args.push(`%${q.find.replace(/[\\%_]/g, "\\$&")}%`); w.push(`(p.name ilike $${args.length} or p.phone like $${args.length} or p.reference ilike $${args.length} or p.gateway_id ilike $${args.length} or p.receipt_year || '/' || lpad(p.receipt_no::text,5,'0') like $${args.length})`); }
  return (await db.query<Payment>(`select ${COLS} from payment p where ${w.join(" and ")} order by p.paid_at desc, p.id desc limit ${limit}`, args)).rows;
}
// Money in counts on the day it came, money returned on the day it was returned.
export type Totals = { got: number; count: number; back: number; purposes: { purpose: Purpose; n: number; got: number; back: number }[]; hows: { how: How; n: number; got: number }[] };
export async function totals(from: string, to: string, test: boolean): Promise<Totals> {
  const args = [from, to, test], [{ rows: g }, { rows: b }] = await Promise.all([
    db.query<{ purpose: Purpose; how: How; n: number; got: number }>(`select purpose, how, count(*)::int as n, sum(amount)::int as got from payment p where status = 'paid' and ${day("paid_at")} between $1 and $2 and test = $3 group by 1, 2`, args),
    db.query<{ purpose: Purpose; back: number }>(`select p.purpose, sum(r.amount)::int as back from refund r join payment p on p.id = r.payment_id where r.status <> 'failed' and ${day("coalesce(r.done_at, r.at)")} between $1 and $2 and p.test = $3 group by 1`, args),
  ]);
  const add = <T,>(l: T[], k: (x: T) => number) => l.reduce((n, x) => n + k(x), 0);
  return {
    got: add(g, (x) => x.got), count: add(g, (x) => x.n), back: add(b, (x) => x.back),
    purposes: (Object.keys(PURPOSES) as Purpose[]).map((purpose) => { const l = g.filter((x) => x.purpose === purpose); return { purpose, n: add(l, (x) => x.n), got: add(l, (x) => x.got), back: b.find((x) => x.purpose === purpose)?.back ?? 0 }; }).filter((x) => x.n || x.back),
    hows: (["online", "cash", "upi", "bank", "cheque"] as How[]).map((how) => { const l = g.filter((x) => x.how === how); return { how, n: add(l, (x) => x.n), got: add(l, (x) => x.got) }; }).filter((x) => x.n),
  };
}
// Money that should go back: the booking was cancelled or refused after payment, or more was paid than is owed now.
export async function toReturn() {
  return (await db.query<{ purpose: Purpose; item: string; name: string; extra: number; payment: string }>(`with got as (select p.purpose, p.item, max(p.name) as name, max(p.id) as payment, sum(p.amount - ${BACK})::int as net from payment p where p.status = 'paid' and p.item is not null and (not p.test or $1) group by p.purpose, p.item)
    select g.purpose, g.item, g.name, g.payment, (g.net - o.owed)::int as extra from got g join (
      select 'sanskar' as purpose, b.id, case when b.status = 'cancelled' then 0 else ${SANSKAR_TOTAL} end as owed from sanskar b union all
      select 'hall', id, case when status = 'confirmed' then rent else 0 end from hall_booking union all
      select 'wedding', id, case when status in ('refused','cancelled') or fee_free then 0 else 2147483647 end from event_entry union all
      select 'yatra', e.id, case when e.status <> 'ok' or e.fee_free then 0 else p.fare * e.people end from event_entry e join post p on p.id = e.post_id union all
      select 'election', c.id, case when c.status = 'refused' then 0 else 2147483647 end from candidate c union all
      select 'match', id, case when fee_free then 0 else 2147483647 end from listing) o on o.purpose = g.purpose and o.id = g.item where g.net > o.owed order by g.payment limit 200`, [testing()])).rows;
}
export const unsentRefunds = async () => (await db.query<{ payment_id: string; amount: number; name: string; note: string }>("select r.payment_id, r.amount, p.name, r.note from refund r join payment p on p.id = r.payment_id where r.status = 'sent' order by r.id limit 100")).rows;
