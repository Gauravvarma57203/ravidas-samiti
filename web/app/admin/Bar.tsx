import Link from "next/link";
import type { Staff } from "@/lib/auth";
import { logout } from "./actions";

export const TABS = { messages: "संदेश", jobs: "नौकरी के आवेदन", posts: "समाचार और कार्यक्रम", people: "पदाधिकारी", photos: "फोटो और वीडियो", docs: "PDF फाइलें", pages: "पृष्ठों का लेख" };
export default function Bar({ who, now }: { who: Staff; now: string }) {
  const links: [string, string, string][] = [["families", "/admin/families", "परिवार"], ["temples", "/admin/temples", "मंदिर और कार्यालय"]];
  if (who.role !== "ward") links.push(["requests", "/admin/requests", "वैवाहिक और आवेदन"], ["bookings", "/admin/bookings", "संस्कार बुकिंग"], ["halls", "/admin/halls", "भवन और छात्रावास"], ["partners", "/admin/partners", "सहकारी बाजार"], ["notices", "/admin/notices", "सूचनाएं"], ["reports", "/admin/reports", "रिपोर्ट"]);
  links.push(["super", "national"].includes(who.role) ? ["events", "/admin/events", "पंजीयन और पास"] : ["check", "/admin/events/check", "पास की जांच"]);
  if (["super", "national"].includes(who.role)) links.push(["elections", "/admin/elections", "चुनाव"], ["money", "/admin/money", "भुगतान और हिसाब"]);
  if (who.role === "super") links.push(["staff", "/admin/staff", "समिति के लॉगिन"], ...Object.entries(TABS).map(([k, l]): [string, string, string] => [k, `/admin?tab=${k}`, l]));
  return (
    <>
      <header className="abar"><Link href="/hi">वेबसाइट देखें</Link><div><span>{who.name}</span>{who.id && <Link href="/admin/password">पासवर्ड</Link>}<form action={logout}><button>लॉगआउट</button></form></div></header>
      <nav className="atabs" aria-label="एडमिन">{links.map(([k, href, l]) => <Link key={k} href={href} aria-current={k === now ? "page" : undefined}>{l}</Link>)}</nav>
    </>
  );
}
