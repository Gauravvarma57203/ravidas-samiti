"use client";
import { remove } from "./actions";

export default function Remove({ tab, id, name }: { tab: string; id: string; name: string }) {
  return (
    <form action={remove} onSubmit={(e) => { if (!window.confirm(`"${name}" को हमेशा के लिए हटाएं? इसे वापस नहीं लाया जा सकता।`)) e.preventDefault(); }}>
      <input type="hidden" name="tab" value={tab} /><input type="hidden" name="id" value={id} />
      <button className="danger">हटाएं</button>
    </form>
  );
}
