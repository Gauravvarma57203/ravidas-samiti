import { savePackage } from "../actions";
import Place from "@/components/Place";
import type { Package } from "@/lib/partners";

export default function PackageForm({ p }: { p?: Package }) {
  return (
    <form action={savePackage} className="aform">{p && <input type="hidden" name="id" value={p.id} />}
      <label><span>पैकेज का नाम, हिंदी *</span><input name="name_hi" maxLength={120} defaultValue={p?.name_hi} required /></label><label><span>नाम, अंग्रेजी</span><input name="name_en" maxLength={120} defaultValue={p?.name_en} /></label>
      <Place state={p?.state} district={p?.district} />
      <label><span>कम से कम मेहमान *</span><input name="guests" inputMode="numeric" defaultValue={p?.guests} required /></label><label><span>ज्यादा से ज्यादा मेहमान *</span><input name="max_guests" inputMode="numeric" defaultValue={p?.max_guests} required /></label>
      <label className="wide"><span>विवरण, हिंदी (जैसे 10 से 12 व्यंजन का मेन्यू)</span><textarea name="body_hi" rows={5} maxLength={3000} defaultValue={p?.body_hi} /></label><label className="wide"><span>विवरण, अंग्रेजी</span><textarea name="body_en" rows={4} maxLength={3000} defaultValue={p?.body_en} /></label>
      <label><span>फोटो (JPG, PNG या WebP)</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label><label className="tick"><input type="checkbox" name="open" defaultChecked={p?.open} />वेबसाइट पर दिखाएं</label>
      <div className="wide"><button className="btn">सहेजें</button></div>
    </form>
  );
}
