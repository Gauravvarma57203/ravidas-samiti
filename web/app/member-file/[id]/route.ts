import { access } from "@/lib/directory";
import { serve } from "@/lib/listings";
import { memberFile } from "@/lib/match";

// Photos and papers of matrimonial profiles and scholarship forms. The rules are in lib/match.ts.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await access();
  return serve(typeof who === "string" ? null : await memberFile(who.id, (await params).id));
}
