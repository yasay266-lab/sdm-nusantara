"use client";

import { useState } from "react";

export function SalinTombol({ teks, label = "Salin info" }: { teks: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="btn-outline text-sm" onClick={async () => {
      try { await navigator.clipboard.writeText(teks + "\n" + location.href); setOk(true); setTimeout(() => setOk(false), 2000); } catch { /* peramban menolak */ }
    }}>{ok ? "Tersalin ✓" : label}</button>
  );
}
