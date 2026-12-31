import { headers } from "next/headers";
import { randomInt } from "node:crypto";

const WINDOW = 10 * 60_000;
const recent = new Map<string, number[]>();

// True once `key` has been used more than `limit` times in ten minutes.
export function overLimit(key: string, limit: number) {
  const now = Date.now();
  if (recent.size > 5000) for (const [k, v] of recent) if (now - v[v.length - 1] > WINDOW) recent.delete(k);
  const hits = (recent.get(key) ?? []).filter((x) => now - x < WINDOW);
  if (hits.length >= limit) return true;
  recent.set(key, [...hits, now]);
  return false;
}

// The last address is the one our own proxy saw. Anything before it is typed by the visitor and can be faked.
// One home or office gets a whole block of IPv6 addresses, so those count as one visitor.
async function visitor() {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",").at(-1)!.trim().replace(/^::ffff:/i, "");
  return (ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip) || "unknown";
}
// The same, counted per visitor.
export const tooMany = async (what: string, limit = 5) => overLimit(`${what} ${await visitor()}`, limit);

export const newRef = (n = 6) => Array.from({ length: n }, () => "ACDEFGHJKMNPQRTUVWXY34679"[randomInt(25)]).join("");
