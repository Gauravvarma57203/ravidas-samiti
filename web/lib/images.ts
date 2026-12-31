import sharp from "sharp";

// Re-encoding removes hidden data such as the GPS location in phone photos, and proves the file really is a picture.
export async function toWebp(file: File, side = 2000) {
  if (file.size > 15 * 1048576) return null;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 }), { format } = await img.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return null; // no SVG: it can carry code and links
    return await img.rotate()
      .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  } catch { return null; }
}
export const isPdf = (b: Buffer) => b.subarray(0, 5).toString() === "%PDF-";
