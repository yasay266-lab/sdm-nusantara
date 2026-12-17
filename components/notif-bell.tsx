"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { tandaiDibaca } from "@/app/actions/notifikasi";

type Item = { id: string; tingkat: string; judul: string; konteks: string; aksiLabel: string | null; aksiUrl: string | null; dibaca: boolean; createdAt: string };
const WARNA: Record<string, string> = { KRITIS: "bg-danger", TINDAKAN: "bg-accent", PELUANG: "bg-success", INFO: "bg-slate-400" };
const LABEL: Record<string, string> = { KRITIS: "Kritis", TINDAKAN: "Perlu tindakan", PELUANG: "Peluang", INFO: "Informasi" };

export function NotifBell({ items, semuaUrl }: { items: Item[]; semuaUrl: string }) {
  const [buka, setBuka] = useState(false);
  const [list, setList] = useState(items);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setList(items), [items]);
  useEffect(() => {
    if (!buka) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    addEventListener("keydown", esc);
    ref.current?.focus();
    return () => removeEventListener("keydown", esc);
  }, [buka]);
  const belum = list.filter((n) => !n.dibaca).length;

  // Kelompokkan notifikasi serupa (judul sama) agar panel tidak penuh.
  const grup: (Item & { n: number })[] = [];
  for (const n of list) {
    const g = grup.find((x) => x.judul === n.judul && x.tingkat === n.tingkat);
    if (g) g.n++;
    else grup.push({ ...n, n: 1 });
  }

  return (
    <>
      <button aria-label={`Notifikasi, ${belum} belum dibaca`} onClick={() => setBuka(true)} className="relative grid h-11 w-11 place-items-center rounded-lg text-slate-200 hover:bg-dark-2">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {belum > 0 && <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">{belum}</span>}
      </button>
      {buka && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50" onClick={() => setBuka(false)}>
          <div ref={ref} tabIndex={-1} role="dialog" aria-label="Notifikasi" className="flex h-full w-full max-w-md flex-col bg-white text-dark shadow-2xl outline-none" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 p-4">
              <h2 className="text-lg font-bold">Notifikasi</h2>
              <div className="flex gap-1">
                {belum > 0 && (
                  <button className="btn-ghost min-h-[36px] text-sm" onClick={async () => { await tandaiDibaca(); setList((l) => l.map((x) => ({ ...x, dibaca: true }))); }}>Tandai semua dibaca</button>
                )}
                <button aria-label="Tutup" className="btn-ghost min-h-[36px]" onClick={() => setBuka(false)}>✕</button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {grup.length === 0 && <p className="p-6 text-center text-body">Belum ada notifikasi.</p>}
              {grup.map((n) => (
                <div key={n.id} className={`flex gap-3 border-b border-slate-100 p-4 ${n.dibaca ? "" : "bg-primary-soft/40"}`}>
                  <span className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${WARNA[n.tingkat] ?? "bg-slate-400"}`} aria-hidden />
                  <div className="grid gap-1">
                    <div className="text-xs font-semibold text-body">{LABEL[n.tingkat]} · {formatDistanceToNow(new Date(n.createdAt), { locale: id, addSuffix: true })}</div>
                    <div className="font-semibold">{n.judul}{n.n > 1 ? <span className="ml-1 text-xs text-body">(+{n.n - 1} serupa)</span> : null}</div>
                    <p className="text-sm text-body">{n.konteks}</p>
                    {n.aksiUrl && <Link href={n.aksiUrl} onClick={() => setBuka(false)} className="text-sm font-semibold text-primary">{n.aksiLabel ?? "Buka"} →</Link>}
                  </div>
                </div>
              ))}
            </div>
            <Link href={semuaUrl} onClick={() => setBuka(false)} className="border-t border-slate-200 p-4 text-center text-sm font-semibold text-primary">Lihat semua dan atur notifikasi</Link>
          </div>
        </div>
      )}
    </>
  );
}
