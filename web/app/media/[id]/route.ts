import { db } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) return new Response("Not found", { status: 404 });
  const { rows } = await db.query("select bytes from photo p where id = $1 and not exists (select 1 from item where photo_id = p.id and status <> 'approved') and not exists (select 1 from candidate where photo_id = p.id and status <> 'accepted')", [id]);
  // A photo that the samiti has not checked yet is never public.
  if (!rows[0]) return new Response("Not found", { status: 404 });
  return new Response(rows[0].bytes, { headers: { "content-type": "image/webp", "x-content-type-options": "nosniff", "cache-control": "public, max-age=86400" } });
}
