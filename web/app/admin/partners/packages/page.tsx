import Link from "next/link";
import { redirect } from "next/navigation";
import PackageForm from "./PackageForm";
import Bar from "../../Bar";
import { reader, type Search } from "@/lib/adminform";
import { areaName } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { offered, packageItems, packages, priced } from "@/lib/partners";
import { finance } from "@/lib/pay";
import { rupees } from "@/lib/rupees";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { dropped: "पैकेज हटा दिया गया।", missing: "नाम, जिला और मेहमानों की संख्या सही भरें।", photo: "फोटो नहीं खुली। JPG, PNG या WebP फोटो चुनें, 15 MB तक।" };
export default async function Packages({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/partners");
  const raw = reader(await searchParams)("note"), list = await Promise.all((await packages(true)).map(async (p) => ({ p, items: await packageItems(p.id) })));
  return (
    <>
      <Bar who={who} now="partners" />
      <main className="abody"><p><Link href="/admin/partners">सहकारी बाजार</Link></p><h1>विवाह पैकेज</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "dropped" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <ul className="list">{list.map(({ p, items }) => <li key={p.id} className={p.open ? "" : "handled"}><p className="meta">{areaName(p.district, "hi")}, {p.guests} से {p.max_guests} मेहमान{!p.open && ", छिपा हुआ"}</p><h2><Link href={`/admin/partners/packages/${p.id}`}>{p.name_hi}</Link></h2><p>{items.length ? `${p.guests} मेहमानों के लिए ${rupees(priced(items, p.guests).price)}` : "अभी कोई सेवा नहीं जोड़ी"}</p>{items.length > 0 && !offered(items) && <p className="err">इसकी कोई सेवा अभी उपलब्ध नहीं है, इसलिए पैकेज वेबसाइट पर नहीं दिखता।</p>}</li>)}</ul>
        <details className="adder" open={!list.length}><summary>नया पैकेज बनाएं</summary><PackageForm /></details>
      </main>
    </>
  );
}
