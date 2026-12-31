import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { dropPackage, packageItem } from "../../actions";
import PackageForm from "../PackageForm";
import Bar from "../../../Bar";
import Sure from "@/components/Sure";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { CATS, saving, type Cat } from "@/lib/cats";
import { forPackages, offered, packageById, packageItems, priced } from "@/lib/partners";
import { finance } from "@/lib/pay";
import { rupees } from "@/lib/rupees";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", item: "सेवा चुनें और संख्या 1 से 1000 के बीच लिखें।", missing: "नाम, जिला और मेहमानों की संख्या सही भरें।", photo: "फोटो नहीं खुली। JPG, PNG या WebP फोटो चुनें, 15 MB तक।" };
export default async function PackagePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff();
  if (!finance(who)) redirect("/admin/partners");
  const p = await packageById((await params).id), raw = reader(await searchParams)("note");
  if (!p) notFound();
  const [items, all] = await Promise.all([packageItems(p.id), forPackages()]), s = priced(items, p.guests), cats = [...new Set(all.map((x) => x.cat))] as Cat[];
  return (
    <>
      <Bar who={who} now="partners" />
      <main className="abody"><p><Link href="/admin/partners/packages">विवाह पैकेज</Link></p><h1>{p.name_hi}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "saved" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        {items.length > 0 && <p>{p.guests} मेहमानों के लिए <strong>{rupees(s.price)}</strong>, बाजार में {rupees(s.market)}, यानी {saving(s.market, s.price)}% कम। समिति के नियम में विवाह पैकेज 30 से 40% कम रखने की बात है।</p>}
        {items.length > 0 && !offered(items) && <p className="note bad">इसकी कोई सेवा अभी उपलब्ध नहीं है, इसलिए पैकेज वेबसाइट पर नहीं दिखता।</p>}
        <section className="part"><h2>इसमें क्या शामिल है</h2><ul className="kin">{items.map((x) => <li key={x.id}><div className="rate"><div><h3>{x.name_hi}</h3><p>{CATS[x.cat].label.hi}, {x.firm}. {x.qty > 1 && `${x.qty} × `}{x.unit}{x.per_guest && ", हर मेहमान के लिए"}{!x.live && ". अभी उपलब्ध नहीं"}</p></div><p className="price"><strong>{rupees(x.price)}</strong></p></div><form action={packageItem}><input type="hidden" name="package" value={p.id} /><input type="hidden" name="item" value={x.id} /><input type="hidden" name="what" value="drop" /><button className="undo">हटाएं</button></form></li>)}</ul></section>
        <form action={packageItem} className="aform gap"><h2>सेवा जोड़ें या संख्या बदलें</h2><input type="hidden" name="package" value={p.id} /><label className="wide"><span>मंजूर दर वाली सेवा</span><select name="item">{cats.map((c) => <optgroup key={c} label={CATS[c].label.hi}>{all.filter((x) => x.cat === c).map((x) => <option key={x.id} value={x.id}>{x.name_hi}, {rupees(x.price)} / {x.unit}, {x.firm}</option>)}</optgroup>)}</select></label>
          <label><span>संख्या</span><input name="qty" inputMode="numeric" defaultValue={1} /></label><label className="tick"><input type="checkbox" name="per_guest" />यह संख्या हर मेहमान के लिए है (जैसे प्लेट)</label><div className="wide"><button className="btn">जोड़ें</button></div></form>
        <h2 className="gap">पैकेज की जानकारी</h2><PackageForm p={p} />
        <Sure act={dropPackage} ask="यह पैकेज हमेशा के लिए हटाएं?"><input type="hidden" name="id" value={p.id} /><button className="undo">पैकेज हटाएं</button></Sure>
      </main>
    </>
  );
}
