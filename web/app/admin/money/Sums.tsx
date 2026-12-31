import type { Totals } from "@/lib/pay";
import { HOWS, PURPOSES, rupees } from "@/lib/rupees";

export default function Sums({ s }: { s: Totals }) {
  return (
    <>
      <dl className="sums money"><div><dd>{rupees(s.got)}</dd><dt>मिले, {s.count} रसीदें</dt></div><div><dd>{rupees(s.back)}</dd><dt>वापस किए</dt></div><div><dd>{rupees(s.got - s.back)}</dd><dt>शुद्ध आय</dt></div></dl>
      {s.count > 0 && <div className="totals">
        <table><caption>किस काम के लिए</caption><tbody>{s.purposes.map((x) => <tr key={x.purpose}><th scope="row">{PURPOSES[x.purpose].hi} ({x.n}){x.back > 0 && <><br /><span className="hint">वापस {rupees(x.back)}</span></>}</th><td>{rupees(x.got)}</td></tr>)}</tbody></table>
        <table><caption>कैसे मिले</caption><tbody>{s.hows.map((x) => <tr key={x.how}><th scope="row">{HOWS[x.how].hi} ({x.n})</th><td>{rupees(x.got)}</td></tr>)}</tbody></table>
      </div>}
    </>
  );
}
