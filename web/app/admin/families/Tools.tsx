"use client";
import { useActionState } from "react";
import { makeCode, removeFamily, type Code } from "./actions";

export function CodeButton({ id, act = makeCode }: { id: string; act?: (p: Code, f: FormData) => Promise<Code> }) {
  const [s, action, busy] = useActionState(act, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {s.error && <p className="err" role="alert">{s.error}</p>}
      {s.code ? <p role="status">कोड: <strong className="code">{s.code}</strong><br />यह 24 घंटे चलेगा और दोबारा नहीं दिखेगा। इसे केवल दर्ज मोबाइल नंबर पर फोन करके बताएं।</p>
        : <button className="btn dark" disabled={busy}>पासवर्ड कोड बनाएं</button>}
    </form>
  );
}
export function Remove({ id, ask, label, act = removeFamily }: { id: string; ask: string; label: string; act?: (f: FormData) => Promise<void> }) {
  return (
    <form action={act} onSubmit={(e) => { if (!window.confirm(ask)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} /><button className="danger linkish">{label}</button>
    </form>
  );
}
