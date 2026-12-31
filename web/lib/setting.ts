import { db } from "./db";

// What the main admin controls. Everything is off until the samiti confirms its rates and rules.
export type Setting = { online: boolean; sanskar: boolean; halls: boolean; membership: number; match: number; wedding: number; pan: string; tax: string };
const START: Setting = { online: false, sanskar: false, halls: false, membership: 0, match: 0, wedding: 0, pan: "", tax: "" };
export async function setting(): Promise<Setting> {
  return { ...START, ...(await db.query("select value from setting where key = 'money'")).rows[0]?.value };
}
// Public pages must still open if the database is down.
export const settingOrOff = () => setting().catch(() => START);
export const saveSetting = (v: Setting, actor: string) => db.query("insert into setting (key, value, actor) values ('money',$1,$2) on conflict (key) do update set value = $1, actor = $2, updated_at = now()", [v, actor]);

// The partner network. min: the least discount on the open-market price, in percent. share: the part of each finished order that goes to the welfare fund.
export type TradeSetting = { open: boolean; min: number; share: number; fee: number };
const TRADE: TradeSetting = { open: false, min: 15, share: 2, fee: 0 };
export async function tradeSetting(): Promise<TradeSetting> {
  return { ...TRADE, ...(await db.query("select value from setting where key = 'trade'")).rows[0]?.value };
}
export const tradeOrOff = () => tradeSetting().catch(() => TRADE);
export const saveTrade = (v: TradeSetting, actor: string) => db.query("insert into setting (key, value, actor) values ('trade',$1,$2) on conflict (key) do update set value = $1, actor = $2, updated_at = now()", [v, actor]);
