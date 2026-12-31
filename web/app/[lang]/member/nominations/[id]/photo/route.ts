import { db } from "@/lib/db";
import { access } from "@/lib/directory";
import { myNomination } from "@/lib/elections";
import { serve } from "@/lib/listings";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await access(), c = typeof who === "string" ? null : await myNomination(who.id, (await params).id);
  const { rows: [r] } = c?.photo_id ? await db.query("select bytes from photo where id = $1", [c.photo_id]) : { rows: [] };
  return serve(r ? { mime: "image/webp", bytes: r.bytes, slot: "photo" } : null);
}
