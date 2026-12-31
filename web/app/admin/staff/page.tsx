import Bar from "../Bar";
import { AddStaff, NewPassword } from "./Forms";
import { toggleStaff } from "./actions";
import { areaName } from "@/lib/areas";
import { guard, guardStaff } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
const SHORT: Record<string, string> = { national: "राष्ट्रीय", state: "प्रदेश", district: "जिला", ward: "वार्ड या ग्राम प्रभारी" };

export default async function StaffPage() {
  await guard();
  const who = await guardStaff();
  const { rows } = await db.query("select id, name, phone, role, state, district, area, active, must_change from staff order by active desc, id");
  return (
    <>
      <Bar who={who} now="staff" />
      <main className="abody"><h1>समिति के लॉगिन</h1><AddStaff />
        <ul className="list">{rows.map((s) => (
          <li key={s.id} className={s.active ? "" : "handled"}>
            <p className="meta">{SHORT[s.role]}{s.state && `, ${areaName(s.state, "hi")}`}{s.district && `, ${areaName(s.district, "hi")}`}{s.area && `, ${s.area}`}{!s.active && ", बंद"}{s.active && s.must_change && ", अभी अपना पासवर्ड नहीं बनाया"}</p>
            <h2>{s.name}</h2><p>{s.phone}</p>
            <div className="tools"><form action={toggleStaff}><input type="hidden" name="id" value={s.id} /><button>{s.active ? "लॉगिन बंद करें" : "लॉगिन चालू करें"}</button></form>{s.active && <NewPassword id={s.id} />}</div>
          </li>
        ))}</ul>
      </main>
    </>
  );
}
