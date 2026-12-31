"use client";
import { useActionState, useState } from "react";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { addStaff, newStaffPassword, ownPassword, type Made } from "./actions";

const START: Made = { attempt: 0 };
export const ROLES: Record<string, string> = { national: "राष्ट्रीय: सभी परिवार, अंतिम स्वीकृति", state: "प्रदेश: अपने राज्य के परिवार, अंतिम स्वीकृति", district: "जिला: अपने जिले के परिवार, अनुशंसा", ward: "वार्ड या ग्राम प्रभारी: केवल अपने भरे फॉर्म" };
const Done = ({ s }: { s: Made }) => s.password ? <p className="note wide" role="status">{s.name} का पासवर्ड: <strong className="code">{s.password}</strong><br />यह दोबारा नहीं दिखेगा। इसे फोन पर बताएं। पहली बार लॉगिन पर नया पासवर्ड बनाना होगा।</p> : s.error ? <p className="note bad wide" role="alert">{s.error}</p> : null;

export function AddStaff() {
  const [s, action, busy] = useActionState(addStaff, START);
  const [v, setV] = useState({ name: "", phone: "", role: "", state: HOME_STATE, district: "", area: "" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value, ...(k === "state" ? { district: "" } : {}) });
  const local = ["district", "ward"].includes(v.role);
  return (
    <form action={action} className="aform">
      <h2>नया लॉगिन बनाएं</h2><Done s={s} />
      <label><span>नाम *</span><input name="name" required value={v.name} onChange={set("name")} /></label>
      <label><span>मोबाइल नंबर *</span><input name="phone" type="tel" required value={v.phone} onChange={set("phone")} /></label>
      <label className="wide"><span>जिम्मेदारी *</span><select name="role" required value={v.role} onChange={set("role")}><option value="">चुनें</option>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      {v.role && v.role !== "national" && <label><span>राज्य *</span><select name="state" value={v.state} onChange={set("state")}>{STATES.map((x) => <option key={x.value} value={x.value}>{x.label.hi}</option>)}</select></label>}
      {local && <label><span>जिला *</span>{v.state === HOME_STATE ? <select name="district" required value={v.district} onChange={set("district")}><option value="">चुनें</option>{DISTRICTS.map((x) => <option key={x.value} value={x.value}>{x.label.hi}</option>)}</select> : <input name="district" required value={v.district} onChange={set("district")} />}</label>}
      {v.role === "ward" && <label><span>वार्ड या ग्राम</span><input name="area" value={v.area} onChange={set("area")} /></label>}
      <p className="wide"><button className="btn" disabled={busy}>लॉगिन बनाएं</button></p>
    </form>
  );
}
export function NewPassword({ id }: { id: string }) {
  const [s, action, busy] = useActionState(newStaffPassword, START);
  return <form action={action}><input type="hidden" name="id" value={id} />{s.password ? <Done s={s} /> : <button disabled={busy}>नया पासवर्ड दें</button>}</form>;
}
export function OwnPassword() {
  const [s, action, busy] = useActionState(ownPassword, START);
  return (
    <form action={action} className="aform"><Done s={s} />
      <label><span>पुराना पासवर्ड</span><input name="old" type="password" required autoComplete="current-password" /></label>
      <label><span>नया पासवर्ड, कम से कम 10 अक्षर</span><input name="password" type="password" required autoComplete="new-password" /></label>
      <p className="wide"><button className="btn" disabled={busy}>पासवर्ड बदलें</button></p>
    </form>
  );
}
