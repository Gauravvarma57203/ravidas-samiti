import Bar from "../Bar";
import { addNotice, dropNotice } from "./actions";
import Sure from "@/components/Sure";
import { areaName } from "@/lib/areas";
import { indiaToday } from "@/lib/census";
import { NAME } from "@/lib/content";
import { NKINDS, readers, staffNotices } from "@/lib/notices";
import { areaOf, guardReports, places } from "@/lib/report";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सूचना सदस्यों के पृष्ठ पर दिखने लगी है।", removed: "सूचना हटा दी गई।", missing: "शीर्षक, संदेश और आगे की तारीख भरें।" };

export default async function Notices({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardReports(), raw = String((await searchParams).note ?? ""), [list, areas, all] = await Promise.all([staffNotices(who), places(who), readers(who, { state: "", district: "" })]);
  const states = [...new Set(areas.map((p) => p.state))], day = new Date(Date.parse(indiaToday()) + 14 * 864e5).toISOString().slice(0, 10);
  const count = (s: string, d: string) => all.filter((r) => (!s || r.state === s) && (!d || r.district.toLowerCase() === d.toLowerCase())).length;
  return (
    <>
      <Bar who={who} now="notices" />
      <main className="abody">
        <h1>सदस्यों को सूचना</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "missing" ? "note bad" : "note"} role="status">{NOTES[raw]}</p>}
        <p>आपका क्षेत्र: {areaOf(who)}. इसमें {all.length} सत्यापित परिवार हैं।</p>
        <p>सूचना परिवारों को लॉगिन करने पर दिखेगी। SMS, WhatsApp और ईमेल अपने आप नहीं जाते। उसके लिए समिति को SMS कंपनी का खाता और DLT पंजीयन चाहिए।</p>
        <form action={addNotice} className="aform">
          <h2>नई सूचना</h2>
          <label><span>प्रकार *</span><select name="kind">{Object.entries(NKINDS).map(([k, l]) => <option key={k} value={k}>{l.hi}</option>)}</select></label>
          <label><span>कब तक दिखे *</span><input type="date" name="until" required min={indiaToday()} defaultValue={day} /></label>
          {["super", "national"].includes(who.role) && <label><span>राज्य</span><select name="state"><option value="">सभी</option>{states.map((x) => <option key={x} value={x}>{areaName(x, "hi")}</option>)}</select></label>}
          {who.role !== "district" && <label><span>जिला{who.role !== "state" && " (पहले राज्य चुनें)"}</span><select name="district"><option value="">सभी</option>{states.map((x) => <optgroup key={x} label={areaName(x, "hi")}>{areas.filter((p) => p.state === x).map((p) => <option key={p.district} value={p.district}>{areaName(p.district, "hi")}</option>)}</optgroup>)}</select></label>}
          <label className="wide"><span>शीर्षक *</span><input name="title" required maxLength={150} /></label>
          <label className="wide"><span>संदेश *</span><textarea name="body" required rows={5} maxLength={2000} /></label>
          <p className="wide"><button className="btn">सूचना दिखाएं</button></p>
        </form>
        {list.length ? <ul className="list">{list.map((n) => <li key={n.id} className={n.live ? "" : "handled"}>
          <p className="meta">{NKINDS[n.kind].hi}, {showDay(n.at, "hi")}, {n.actor}, {[n.district, n.state].filter(Boolean).map((x) => areaName(x, "hi")).join(", ") || "पूरा भारत"}. {n.live ? `${showDay(n.until, "hi")} तक दिखेगी` : "समय पूरा हुआ"}</p>
          <h2>{n.title}</h2><p className="words">{n.body}</p>
          <div className="tools">
            <a href={`https://wa.me/?text=${encodeURIComponent(`*${n.title}*\n\n${n.body}\n\n${NAME.hi}`)}`} target="_blank" rel="noreferrer">WhatsApp में खोलें</a>
            <a href={`/admin/notices/excel?${new URLSearchParams({ state: n.state, district: n.district })}`}>{count(n.state, n.district)} नंबरों की Excel सूची</a>
            <Sure act={dropNotice} ask={`"${n.title}" को हटाएं?`}><input type="hidden" name="id" value={n.id} /><button className="danger">हटाएं</button></Sure>
          </div></li>)}</ul> : <p>अभी कोई सूचना नहीं है।</p>}
        <p className="hint">Excel सूची में परिवारों के निजी नंबर हैं। इसे केवल समिति की SMS या ईमेल सेवा में डालें और काम के बाद हटा दें। हर डाउनलोड का रिकॉर्ड रखा जाता है।</p>
      </main>
    </>
  );
}
