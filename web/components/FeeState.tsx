import Link from "next/link";
import { waive } from "@/app/admin/money/actions";
import { bill } from "@/lib/pay";
import { rupees, type Purpose } from "@/lib/rupees";

const NAMES: Record<string, string> = { membership: "इस वर्ष की सदस्यता", affiliation: "इस वर्ष का संबद्धता शुल्क", share: "कल्याण कोष अंशदान", yatra: "यात्रा का किराया" };
// Shows the national committee whether a registration fee is paid, and lets it forgive the fee for a poor family.
export default async function FeeState({ purpose, item, free }: { purpose: Exclude<Purpose, "donation" | "sanskar" | "hall">; item: string; free?: boolean }) {
  const b = await bill(purpose, item);
  if (!free && !b?.total) return null;
  return (
    <div className="tools fee"><span>{free ? "शुल्क माफ है।" : ["membership", "share", "affiliation", "yatra"].includes(purpose) ? `${NAMES[purpose]}: ${b!.due ? `${rupees(b!.due)} बाकी है।` : "पूरी राशि मिल गई।"}` : b!.due ? `शुल्क ${rupees(b!.due)} बाकी है।` : "शुल्क मिल गया।"}</span>
      {!free && b!.due > 0 && <Link href={`/admin/money/new?purpose=${purpose}&item=${item}`}>कार्यालय में शुल्क लें</Link>}
      {["match", "wedding", "yatra", "affiliation"].includes(purpose) && (free || b!.due > 0) && <form action={waive}><input type="hidden" name="purpose" value={purpose} /><input type="hidden" name="item" value={item} /><button>{free ? "माफी हटाएं" : "गरीब परिवार: शुल्क माफ करें"}</button></form>}
    </div>
  );
}
