import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.query("select 1");
    return Response.json({ web: "ok", database: "ok" });
  } catch {
    return Response.json({ web: "ok", database: "unavailable" }, { status: 503 });
  }
}
