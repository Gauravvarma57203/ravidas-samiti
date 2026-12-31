import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Sums from "../Sums";
import PrintButton from "@/components/PrintButton";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { indiaToday } from "@/lib/census";
import { NAME } from "@/lib/content";
import { db } from "@/lib/db";
import { finance, ledger, totals } from "@/lib/pay";
import { periodQuery, readPeriod } from "@/lib/period";
import { howText, receiptName, rupees } from "@/lib/rupees";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> { const q = readPeriod(reader(await searchParams)); return { title: `samiti-hisab-${q.from}-${q.to}` }; }

const MAX = 3000;
export default async function Print({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/families");
  const q = readPeriod(reader(await searchParams)), [s, list] = await Promise.all([totals(q.from, q.to, q.test), ledger(q, MAX + 1)]);
  await db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,'PDF',$4)", [who.id, who.name, `हिसाब ${q.from} से ${q.to}${q.test ? " (अभ्यास)" : ""}`, Math.min(list.length, MAX)]);
  return (
    <main className="report">
      <style>{"@page{size:A4;margin:12mm}"}</style>
      <p className="noprint"><a href={`/admin/money?${periodQuery(q)}`}>वापस</a></p>
      <header><p>{NAME.hi}</p><h1>आय का हिसाब{q.test && " (अभ्यास, असली नहीं)"}</h1><p>{showDay(q.from, "hi")} से {showDay(q.to, "hi")}. बनाने की तारीख: {showDay(indiaToday(), "hi")}. बनाने वाले: {who.name}</p></header>
      <PrintButton label="प्रिंट करें या PDF बनाएं" />
      <Sums s={s} />
      <table className="rows"><thead><tr>{["रसीद", "तारीख", "नाम", "विवरण", "तरीका", "राशि", "वापस"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{list.slice(0, MAX).map((p) => <tr key={p.id}><td>{receiptName(p)}</td><td>{p.paid!.split("-").reverse().join("-")}</td><td>{p.name}</td><td>{p.lines[0].hi}</td><td>{howText(p.how, p.method, "hi")}</td><td className="num">{rupees(p.amount)}</td><td className="num">{p.back ? rupees(p.back) : ""}</td></tr>)}</tbody></table>
      {list.length > MAX && <p>पहली {MAX} रसीदें दिखाई गई हैं। पूरी सूची Excel में है।</p>}
      {(q.purpose || q.how || q.find) && <p className="hint">यह सूची छांटी हुई है। ऊपर का कुल इस समय की पूरी आय है।</p>}
    </main>
  );
}
