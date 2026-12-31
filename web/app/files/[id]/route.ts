import { db } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) return new Response("Not found", { status: 404 });
  const { rows } = await db.query("select kind, bytes from doc where id = $1", [id]);
  if (!rows[0]) return new Response("Not found", { status: 404 });
  return new Response(rows[0].bytes, { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${rows[0].kind}-${id}.pdf"`, "x-content-type-options": "nosniff" } });
}
