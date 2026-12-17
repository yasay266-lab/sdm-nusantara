"use client";

import { useState } from "react";

/** Tombol dengan dialog konfirmasi bawaan (tanpa window.confirm). */
export function KonfirmasiTombol({ action, label, pesan, variant = "danger" }: { action: () => Promise<void>; label: string; pesan: string; variant?: "danger" | "primary" }) {
  const [buka, setBuka] = useState(false);
  const [jalan, setJalan] = useState(false);
  return (
    <>
      <button type="button" className={`${variant === "danger" ? "btn-danger" : "btn-primary"} w-fit`} onClick={() => setBuka(true)}>{label}</button>
      {buka && (
        <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4" onClick={() => !jalan && setBuka(false)}>
          <div className="card grid w-full max-w-md gap-4 bg-white p-6 text-dark" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold">{label}?</h2>
            <p className="text-body">{pesan}</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setBuka(false)} disabled={jalan} autoFocus>Tidak jadi</button>
              <form action={async () => { setJalan(true); await action(); }}><button className={variant === "danger" ? "btn-danger" : "btn-primary"} disabled={jalan}>{jalan ? "Memproses…" : "Ya, lanjutkan"}</button></form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
