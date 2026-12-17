"use client";

import { useEffect, useRef, useState } from "react";
import type { HasilCheckIn } from "@/lib/services/operasional";

type Detector = { detect: (s: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

/** Check-in: pindai QR lewat kamera (bila peramban mendukung) atau ketik kode tiket. */
export function Pemindai({ aksi }: { aksi: (input: string) => Promise<HasilCheckIn> }) {
  const [hasil, setHasil] = useState<HasilCheckIn | null>(null);
  const [kode, setKode] = useState("");
  const [kamera, setKamera] = useState(false);
  const [dukung, setDukung] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const terakhir = useRef({ v: "", t: 0 });

  useEffect(() => setDukung("BarcodeDetector" in window && !!navigator.mediaDevices), []);

  async function proses(v: string) {
    if (!v.trim() || sibuk) return;
    setSibuk(true);
    try { setHasil(await aksi(v)); } finally { setSibuk(false); setKode(""); }
  }

  useEffect(() => {
    if (!kamera) return;
    let stream: MediaStream | null = null, raf = 0, mati = false;
    const BD = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector;
    const det = new BD({ formats: ["qr_code"] });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (mati || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const loop = async () => {
          if (mati || !video.current) return;
          try {
            const r = await det.detect(video.current);
            const v = r[0]?.rawValue;
            const now = Date.now();
            if (v && (v !== terakhir.current.v || now - terakhir.current.t > 4000)) { terakhir.current = { v, t: now }; await proses(v); }
          } catch { /* frame belum siap */ }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch { setKamera(false); }
    })();
    return () => { mati = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kamera]);

  return (
    <div className="grid gap-4">
      {dukung && (
        <div className="grid gap-2">
          <button type="button" className={kamera ? "btn-outline w-fit" : "btn-primary w-fit"} onClick={() => setKamera(!kamera)}>{kamera ? "Matikan kamera" : "Pindai dengan kamera"}</button>
          {kamera && <video ref={video} muted playsInline className="aspect-square w-full max-w-sm rounded-card bg-black object-cover" />}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); proses(kode); }} className="flex gap-2">
        <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="Ketik kode tiket, mis. TKT-AB12CD" className="font-mono" aria-label="Kode tiket" autoComplete="off" autoFocus />
        <button className="btn-primary" disabled={sibuk}>Check-in</button>
      </form>
      {hasil && (hasil.ok ? (
        <div role="status" className="rounded-card border-2 border-success bg-success-soft p-4 text-success"><b className="text-lg">✓ Check-in berhasil</b><p className="text-dark"><b>{hasil.nama}</b> · {hasil.instansi}<br />{hasil.tiket} · Hadir {hasil.hadir} dari {hasil.total}</p></div>
      ) : (
        <div role="alert" className="rounded-card border-2 border-danger bg-danger-soft p-4 text-danger"><b className="text-lg">✕ Ditolak</b><p className="text-dark">{hasil.alasan}</p></div>
      ))}
    </div>
  );
}
