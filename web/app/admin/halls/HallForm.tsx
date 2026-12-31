import { keepHall } from "./actions";
import Place from "@/components/Place";
import type { Hall } from "@/lib/halls";

export default function HallForm({ h, state, district }: { h?: Hall; state?: string; district?: string }) {
  const area = (k: "about_hi" | "about_en" | "rules_hi" | "rules_en", l: string) => <label><span>{l}</span><textarea name={k} rows={5} defaultValue={h?.[k]} /></label>;
  return (
    <form action={keepHall} className="aform">{h && <input type="hidden" name="id" value={h.id} />}
      {h ? <input type="hidden" name="kind" value={h.kind} /> : <label className="wide"><span>प्रकार *</span><select name="kind"><option value="hall">धर्मशाला या सामुदायिक भवन</option><option value="hostel">छात्रावास</option></select></label>}
      <label><span>नाम (हिंदी) *</span><input name="name_hi" defaultValue={h?.name_hi} maxLength={120} required /></label><label><span>नाम (अंग्रेजी)</span><input name="name_en" defaultValue={h?.name_en} maxLength={120} /></label>
      <label className="wide"><span>पता *</span><input name="address" defaultValue={h?.address} maxLength={300} required /></label>
      <label><span>शहर या गांव *</span><input name="city" defaultValue={h?.city} maxLength={100} required /></label><Place state={h?.state ?? state} district={h?.district ?? district} /><label><span>भवन का फोन (सबको दिखेगा)</span><input name="phone" type="tel" defaultValue={h?.phone} maxLength={25} /></label>
      <label><span>कितने लोगों की जगह</span><input name="places" inputMode="numeric" defaultValue={h?.places ?? ""} /></label><label><span>{h ? (h.kind === "hall" ? "एक दिन का किराया (0 = निःशुल्क) *" : "एक महीने का शुल्क (0 = निःशुल्क) *") : "भवन का एक दिन या छात्रावास का एक महीना (0 = निःशुल्क) *"}</span><input name="rent" inputMode="numeric" defaultValue={h?.rent ?? ""} required /></label>
      {area("about_hi", "सुविधाएं (हिंदी, हर पंक्ति में एक)")}{area("about_en", "सुविधाएं (अंग्रेजी)")}{area("rules_hi", "नियम (हिंदी, हर पंक्ति में एक)")}{area("rules_en", "नियम (अंग्रेजी)")}
      <label className="wide"><span>{h?.photo_id ? "नई फोटो (पुरानी बदलने के लिए)" : "फोटो"}</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
      <label className="tick wide"><input type="checkbox" name="open" defaultChecked={h?.open ?? false} />वेबसाइट पर दिखाएं और बुकिंग लें</label><div className="wide"><button className="btn">सहेजें</button></div>
    </form>
  );
}
