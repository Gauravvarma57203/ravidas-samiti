import { staff } from "@/lib/auth";
import { serve, staffFile } from "@/lib/listings";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await staff();
  return serve(who && !who.mustChange ? await staffFile(who, (await params).id) : null);
}
