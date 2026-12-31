import Link from "next/link";
import { redirect } from "next/navigation";
import { keepAcharya } from "../actions";
import Bar from "../../Bar";
import Place from "@/components/Place";
import { reader, type Search } from "@/lib/adminform";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { acharyas, type Acharya } from "@/lib/sanskar";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", missing: "नाम, शहर, राज्य और जिला भरें।", phone: "मोबाइल नंबर सही नहीं है।", twice: "इस नंबर से एक आचार्य पहले से हैं।", area: "यह जिला आपके क्षेत्र में नहीं है।" };
const Form = ({ a, state, district }: { a?: Acharya; state?: string; district?: string }) => (
  <form action={keepAcharya} className="aform">{a && <input type="hidden" name="id" value={a.id} />}
    <label><span>नाम *</span><input name="name" defaultValue={a?.name} maxLength={100} required /></label><label><span>मोबाइल नंबर *</span><input name="phone" type="tel" defaultValue={a?.phone} maxLength={25} required /></label>
    <label><span>शहर या गांव *</span><input name="city" defaultValue={a?.city} maxLength={100} required /></label><Place state={a?.state ?? state} district={a?.district ?? district} />
    <label><span>कौन से संस्कार कराते हैं, प्रशिक्षण आदि</span><input name="note" defaultValue={a?.note} maxLength={300} /></label>
    <label className="tick wide"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} />अभी सेवा दे रहे हैं</label><div className="wide"><button className="btn">सहेजें</button></div></form>
);
export default async function Acharyas({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (who.role === "ward") redirect("/admin/families");
  const raw = reader(await searchParams)("note"), list = await acharyas(who);
  return (
    <>
      <Bar who={who} now="bookings" />
      <main className="abody">
        <p><Link href="/admin/bookings">संस्कार बुकिंग</Link></p><h1>आचार्य</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "saved" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p>तय होने पर आचार्य का नाम और नंबर उस परिवार को दिखता है, इसलिए आचार्य की सहमति से ही जोड़ें।</p>
        <details className="adder" open={!list.length}><summary>नए आचार्य जोड़ें</summary><Form state={who.state || undefined} district={who.district || undefined} /></details>
        <ul className="list">{list.map((a) => <li key={a.id} className={a.active ? "" : "handled"}><h2>{a.name}</h2><p>{placeLine("hi", a.city, a.district, a.state)}, <a href={`tel:${a.phone}`}>{a.phone}</a>{!a.active && ", अभी सेवा नहीं दे रहे"}</p>{a.note && <p>{a.note}</p>}<details><summary>बदलें</summary><Form a={a} /></details></li>)}</ul>
      </main>
    </>
  );
}
