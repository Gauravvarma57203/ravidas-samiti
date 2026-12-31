import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Returns what is wrong with a new password, or "" when it is fine.
export function passwordProblem(p: string, phone: string, hi: boolean, min = 8) {
  if (p.length < min) return hi ? `कम से कम ${min} अक्षर का पासवर्ड बनाएं।` : `Use a password of at least ${min} characters.`;
  const s = p.toLowerCase(), digits = phone.replace(/\D/g, "").slice(-10);
  const run = ["01234567890", "09876543210", "abcdefghijklmnopqrstuvwxyz", "qwertyuiopasdfghjklzxcvbnm"].some((x) => x.includes(s));
  const common = /^(password|passw0rd|p@ssw0rd|admin|india|bharat|welcome|qwerty|iloveyou|ravidas|jaigurudev|jaibhim|abc|abcd)[\W_]*\d{0,4}[\W_]*$/.test(s);
  if (new Set(s).size < 4 || run || common || (digits.length === 10 && s.includes(digits))) return hi ? "यह पासवर्ड आसानी से पकड़ा जा सकता है। मोबाइल नंबर या 12345678 जैसा पासवर्ड न रखें।" : "This password is easy to guess. Do not use your mobile number or something like 12345678.";
  return "";
}
const derive = (p: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(p.normalize("NFKC"), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1048576 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(p: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await derive(p, salt)).toString("base64")}`;
}
const DUMMY = `${Buffer.alloc(16).toString("base64")}.${Buffer.alloc(32).toString("base64")}`;
// Takes the same time whether or not the account exists, so it does not reveal who is registered.
export async function checkPassword(p: string, saved?: string | null) {
  const [salt, key] = (saved || DUMMY).split(".");
  return timingSafeEqual(await derive(p, Buffer.from(salt, "base64")), Buffer.from(key, "base64")) && !!saved;
}
