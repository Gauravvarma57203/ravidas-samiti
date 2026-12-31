import { headers } from "next/headers";
import QRCode from "qrcode";

export async function site() {
  const set = process.env.SITE_URL?.replace(/\/+$/, "");
  if (set) return set;
  const h = await headers();
  return `${h.get("x-forwarded-proto") === "https" ? "https" : "http"}://${h.get("host")}`;
}
// One svg path of black squares, with the white border scanners need.
export async function qrPath(path: string) {
  const { modules: m } = QRCode.create((await site()) + path, { errorCorrectionLevel: "M" });
  let d = "";
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return { size: m.size + 8, path: d };
}
