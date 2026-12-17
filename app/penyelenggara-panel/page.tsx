import Link from "next/link";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { pemeliharaan } from "@/lib/services/operasional";
import { rataRating } from "@/lib/services/aturan";
import { Bars, Kpi, PageHead } from "@/components/ui";
import { rupiahPenuh, tanggalPendek } from "@/lib/format";
import { PROVINSI } from "@/lib/wilayah";

export default async function Ikhtisar() {
  await pemeliharaan();
  const { peny } = await wajibPenyelenggara();
  const now = await sekarang();
  const awalBulan = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [acara, regs, ulasan, perlu] = await Promise.all([
    db.acara.findMany({ where: { penyelenggaraId: peny.id }, include: { jenisTiket: true } }),
    db.pendaftaran.findMany({ where: { acara: { penyelenggaraId: peny.id } }, include: { tiket: true, peserta: { select: { provinsiId: true } } } }),
    db.ulasan.findMany({ where: { acara: { penyelenggaraId: peny.id } }, select: { rating: true } }),
    db.pendaftaran.count({ where: { acara: { penyelenggaraId: peny.id }, status: "MENUNGGU_BAYAR", klaimBayarPada: { not: null } } }),
  ]);
  const lunas = regs.filter((r) => r.status === "LUNAS");
  const tiketLunas = lunas.flatMap((r) => r.tiket);
  const acaraLewat = new Set(acara.filter((a) => a.mulai < now).map((a) => a.id));
  const tiketLewat = lunas.filter((r) => acaraLewat.has(r.acaraId)).flatMap((r) => r.tiket);
  const hadir = tiketLewat.filter((t) => t.checkInPada).length;
  const harian: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) harian[tanggalPendek(new Date(+now - i * 864e5))] = 0;
  regs.forEach((r) => { const k = tanggalPendek(r.createdAt); if (k in harian) harian[k]!++; });
  const perProv: Record<string, number> = {};
  lunas.forEach((r) => { const n = PROVINSI.find((p) => p.id === r.peserta.provinsiId)?.nama ?? "Tidak diisi"; perProv[n] = (perProv[n] ?? 0) + 1; });
  const mendatang = acara.filter((a) => a.status === "TERBIT" && a.mulai > now).sort((a, b) => +a.mulai - +b.mulai);
  return (
    <div className="grid gap-6">
      <PageHead title="Ikhtisar" desc={peny.nama}><Link href="/penyelenggara-panel/acara/baru" className="btn-accent">+ Buat acara</Link></PageHead>
      {perlu > 0 && <Link href="/penyelenggara-panel/pendaftar?status=KONFIRMASI" className="rounded-card border border-accent bg-orange-950/40 p-4 text-orange-200">{perlu} peserta menunggu konfirmasi transfer. Periksa sekarang →</Link>}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <Kpi label="Acara aktif" value={mendatang.length} />
        <Kpi label="Pendaftaran bulan ini" value={regs.filter((r) => r.createdAt >= awalBulan).length} />
        <Kpi label="Pendapatan lunas" value={<span className="text-xl">{rupiahPenuh(lunas.reduce((s, r) => s + r.total - r.refund, 0))}</span>} note="Sebelum fee platform" />
        <Kpi label="Tingkat kehadiran" value={tiketLewat.length ? `${Math.round((hadir / tiketLewat.length) * 100)}%` : "–"} note="Acara yang sudah berlangsung" />
        <Kpi label="Rating" value={rataRating(ulasan.map((u) => u.rating)) ?? "–"} note={`${ulasan.length} ulasan`} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5"><h2 className="mb-4 text-lg font-bold">Pendaftaran 14 hari terakhir</h2>
          <div className="flex h-40 items-end gap-1" role="img" aria-label="Grafik pendaftaran harian">
            {Object.entries(harian).map(([k, v]) => { const max = Math.max(1, ...Object.values(harian)); return <div key={k} className="flex flex-1 flex-col items-center gap-1" title={`${k}: ${v}`}><span className="text-[10px] text-slate-400">{v || ""}</span><div className="w-full rounded-t bg-primary" style={{ height: `${(v / max) * 120 + 2}px` }} /></div>; })}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-slate-400"><span>{Object.keys(harian)[0]}</span><span>{Object.keys(harian).at(-1)}</span></div>
        </section>
        <section className="card p-5"><h2 className="mb-4 text-lg font-bold">Asal provinsi peserta</h2>{Object.keys(perProv).length ? <Bars rows={Object.entries(perProv).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }))} /> : <p className="text-body">Belum ada peserta lunas.</p>}</section>
      </div>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">Acara mendatang</h2>
        {mendatang.length === 0 ? <p className="text-body">Belum ada acara terbit. <Link href="/penyelenggara-panel/acara/baru" className="text-primary">Buat acara pertama</Link>.</p> : (
          <div className="grid gap-3">{mendatang.map((a) => { const k = a.jenisTiket.reduce((s, t) => s + t.kuota, 0), j = a.jenisTiket.reduce((s, t) => s + t.terjual, 0); return (
            <Link key={a.id} href={`/penyelenggara-panel/acara/${a.id}`} className="grid gap-1 rounded-btn border border-slate-200 p-3 hover:border-primary sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center">
              <span><b>{a.judul}</b><span className="block text-sm text-body">{tanggalPendek(a.mulai, a.zonaWaktu)}</span></span>
              <span className="grid gap-1 text-sm"><span className="num">{j} / {k} terisi</span><span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-accent" style={{ width: `${(j / Math.max(1, k)) * 100}%` }} /></span></span>
            </Link>); })}</div>
        )}
      </section>
    </div>
  );
}
