import { staff } from "@/lib/auth";
import { db } from "@/lib/db";
import { serve } from "@/lib/listings";

// Photos of goods and candidates that are still being checked. Only the samiti sees them.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await staff(), { id } = await params;
  if (!who || who.mustChange || who.role === "ward" || !/^\d{1,15}$/.test(id)) return serve(null);
  const { rows: [r] } = await db.query("select bytes from photo where id = $1", [id]);
  return serve(r ? { mime: "image/webp", bytes: r.bytes, slot: "photo" } : null);
}
