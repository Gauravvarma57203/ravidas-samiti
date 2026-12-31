import Link from "next/link";
import { redirect } from "next/navigation";
import HallForm from "./HallForm";
import Bar from "../Bar";
import { reader, type Search } from "@/lib/adminform";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { staffHalls } from "@/lib/halls";
import { rupees } from "@/lib/rupees";
import { settingOrOff } from "@/lib/setting";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { missing: "नाम, पता, शहर, जिला और किराया भरें।", phone: "मोबाइल नंबर सही नहीं है।", area: "यह जिला आपके क्षेत्र में नहीं है।", photo: "फोटो नहीं खुली। JPG, PNG या WebP फोटो चुनें, 15 MB तक।" };
export default async function Halls({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (who.role === "ward") redirect("/admin/families");
  const raw = reader(await searchParams)("note"), [list, s] = await Promise.all([staffHalls(who), settingOrOff()]);
  return (
    <>
      <Bar who={who} now="halls" />
      <main className="abody">
        <h1>भवन और छात्रावास</h1>
        {!s.halls && <p className="note">वेबसाइट पर भवनों की बुकिंग अभी बंद है। मुख्य एडमिन इसे “भुगतान और हिसाब” की सेटिंग से चालू कर सकते हैं।</p>}
        {Object.hasOwn(NOTES, raw) && <p className="note bad" role="alert">{NOTES[raw]}</p>}
        <ul className="list">{list.map((h) => <li key={h.id} className={h.open ? "" : "handled"}><p className="meta">{h.kind === "hall" ? "भवन" : "छात्रावास"}{!h.open && ", वेबसाइट पर नहीं दिखता"}</p><h2><Link href={`/admin/halls/${h.id}`}>{h.name_hi}</Link></h2><p>{placeLine("hi", h.city, h.district, h.state)}. {h.rent ? `${rupees(h.rent)} ${h.kind === "hall" ? "एक दिन" : "महीना"}` : "निःशुल्क"}</p>{h.waiting > 0 && <p><strong>{h.waiting} अनुरोध देखना बाकी</strong></p>}</li>)}</ul>
        <details className="adder" open={!list.length}><summary>नया भवन या छात्रावास जोड़ें</summary><HallForm state={who.state || undefined} district={who.district || undefined} /></details>
      </main>
    </>
  );
}
