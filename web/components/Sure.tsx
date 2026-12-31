"use client";
import type { ReactNode } from "react";

// A form that asks once more before it does something that cannot be undone.
export default function Sure({ act, ask, className, children }: { act: (f: FormData) => Promise<void>; ask: string; className?: string; children: ReactNode }) {
  return <form action={act} className={className} onSubmit={(e) => { if (!window.confirm(ask)) e.preventDefault(); }}>{children}</form>;
}
