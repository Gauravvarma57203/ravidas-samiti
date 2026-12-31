// Small helpers shared by the admin's form actions.
export const get = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").replaceAll("\0", "").trim().slice(0, max);
export const isId = (v: string) => /^\d{1,15}$/.test(v);
export const isKey = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
// Whole rupees or another plain number. Anything else, such as 1.5 or -3, is refused rather than guessed.
export function whole(f: FormData, k: string, min: number, max: number): number | null {
  const s = get(f, k, 20).replace(/[,\s₹]/g, "").replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  return /^\d{1,9}$/.test(s) && Number(s) >= min && Number(s) <= max ? Number(s) : null;
}
export type Search = Promise<Record<string, string | string[] | undefined>>;
export const reader = (q: Record<string, string | string[] | undefined>) => (k: string) => (typeof q[k] === "string" ? (q[k] as string).replaceAll("\0", "").trim().slice(0, 150) : "");
