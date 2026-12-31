import type { Kind, Summary } from "@/lib/report";

export const num = (n: number) => n.toLocaleString("en-IN");
export default function Totals({ s, kind }: { s: Summary; kind: Kind }) {
  return (
    <>
      <dl className="sums">{kind !== "outstation" && <div><dd>{num(s.members)}</dd><dt>{{ census: "सदस्य", donors: "रक्तदाता", seniors: "वरिष्ठ नागरिक" }[kind]}</dt></div>}<div><dd>{num(s.families)}</dd><dt>परिवार</dt></div></dl>
      <div className="totals">{s.groups.map((g) => (
        <table key={g.title}><caption>{g.title}</caption><tbody>{g.rows.slice(0, 60).map(([k, n]) => <tr key={k}><th scope="row">{k}</th><td>{num(n)}</td></tr>)}{g.rows.length > 60 && <tr><td colSpan={2}>और {g.rows.length - 60}। पूरी सूची Excel में है।</td></tr>}</tbody></table>
      ))}</div>
    </>
  );
}
