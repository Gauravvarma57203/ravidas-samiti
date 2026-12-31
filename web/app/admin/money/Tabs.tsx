import Link from "next/link";
import type { Staff } from "@/lib/auth";

const LINKS: [string, string][] = [["/admin/money", "हिसाब"], ["/admin/money/new?purpose=donation", "दान की रसीद काटें"], ["/admin/money/split", "आचार्य का हिस्सा"]];
export default function Tabs({ who, now }: { who: Staff; now: string }) {
  return <nav className="stages" aria-label="भुगतान">{[...LINKS, ...(who.role === "super" ? [["/admin/money/settings", "शुल्क और सेटिंग"]] : [])].map(([to, name]) => <Link key={to} href={to} aria-current={to.split("?")[0] === now ? "page" : undefined}>{name}</Link>)}</nav>;
}
