"use client";
import { useState } from "react";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";

// State and district for the admin's short forms: a list inside Madhya Pradesh, free text elsewhere.
export default function Place({ state = HOME_STATE, district = "" }: { state?: string; district?: string }) {
  const [s, set] = useState(state);
  return (
    <>
      <label><span>राज्य *</span><select name="state" value={s} onChange={(e) => set(e.target.value)}>{STATES.map((x) => <option key={x.value} value={x.value}>{x.label.hi}</option>)}</select></label>
      <label><span>जिला *</span>{s === HOME_STATE ? <select name="district" defaultValue={district} required><option value="">चुनें</option>{DISTRICTS.map((x) => <option key={x.value} value={x.value}>{x.label.hi}</option>)}</select> : <input name="district" defaultValue={state === s ? district : ""} maxLength={100} required />}</label>
    </>
  );
}
