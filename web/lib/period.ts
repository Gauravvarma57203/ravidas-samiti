import type { Period } from "./pay";
import { indiaToday, realDay } from "./census";
import { isHow, isPurpose, yearOf } from "./rupees";

// The financial year so far, unless other dates are chosen.
export function readPeriod(get: (k: string) => string): Period {
  const today = indiaToday(), start = `${yearOf(today).slice(0, 4)}-04-01`;
  const from = realDay(get("from")) ? get("from") : start, to = realDay(get("to")) ? get("to") : today;
  return { from: from <= to ? from : to, to: from <= to ? to : from, purpose: isPurpose(get("purpose")) ? get("purpose") : "", how: isHow(get("how")) ? get("how") : "", find: get("find").slice(0, 60), test: get("test") === "1" };
}
export const periodQuery = (p: Period, more: Record<string, string> = {}) => new URLSearchParams(Object.entries({ from: p.from, to: p.to, purpose: p.purpose, how: p.how, find: p.find, test: p.test ? "1" : "", ...more }).filter(([, v]) => v)).toString();
