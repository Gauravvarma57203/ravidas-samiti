import Link from "next/link";
import { redirect } from "next/navigation";
import ElectionForm from "./ElectionForm";
import Bar from "../Bar";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { areaOf, elections, STAGE } from "@/lib/elections";
import { finance } from "@/lib/pay";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { missing: "नाम, क्षेत्र, शुल्क और चारों तारीखें सही भरें।", order: "तारीखें क्रम में हों: नामांकन, नाम वापसी, फिर मतदान।" };
export default async function Elections({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const raw = reader(await searchParams)("note"), list = await elections(true);
  return (
    <>
      <Bar who={who} now="elections" />
      <main className="abody"><h1>चुनाव</h1>
        {Object.hasOwn(NOTES, raw) && <p className="note bad" role="alert">{NOTES[raw]}</p>}
        <ul className="list">{list.map((e) => <li key={e.id} className={e.published ? "" : "handled"}><p className="meta">{areaOf(e, "hi")}, मतदान {showDay(e.poll_day, "hi")}{!e.published && ", वेबसाइट पर नहीं दिखता"}</p><h2><Link href={`/admin/elections/${e.id}`}>{e.title_hi}</Link></h2><p>{STAGE[e.stage].hi}</p></li>)}</ul>
        <details className="adder" open={!list.length}><summary>नया चुनाव बनाएं</summary><ElectionForm /></details>
      </main>
    </>
  );
}
