import Link from "next/link";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { Flash, Kpi, PageHead, StatusPill } from "@/components/ui";
import { ajukanPencairan } from "@/app/actions/penyelenggara";
import { FEE_PERSEN, JENDELA_KOMPLAIN_JAM, MODE_BAYAR, label } from "@/lib/constants";
import { rupiahPenuh, tanggalPendek } from "@/lib/format";

export default async function Keuangan({ searchParams }: { searchParams: Promise<{ pesan?: string; galat?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const sp = await searchParams;
  const [trx, cair] = await Promise.all([
    db.pendaftaran.findMany({ where: { acara: { penyelenggaraId: peny.id }, status: { in: ["LUNAS", "REFUND"] } }, include: { acara: { select: { judul: true } }, pembayaran: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.pencairan.findMany({ where: { penyelenggaraId: peny.id }, orderBy: { waktu: "desc" } }),
  ]);
  return (
    <div className="grid gap-5">
      <PageHead title="Keuangan" />
      <Flash pesan={sp.pesan} galat={sp.galat} />
      {MODE_BAYAR === "manual" ? (
        <p className="card p-4 text-sm text-body">Mode transfer langsung: peserta membayar ke rekening Anda sendiri, jadi tidak ada pencairan. Angka di bawah adalah pendapatan yang tercatat. Fee platform {FEE_PERSEN}% untuk acara berbayar ditagihkan terpisah oleh admin.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
            <Kpi label="Saldo tertahan" value={<span className="text-xl">{rupiahPenuh(peny.saldoTertahan)}</span>} tone="accent" note={`Cair otomatis ${JENDELA_KOMPLAIN_JAM} jam setelah acara selesai`} />
            <Kpi label="Saldo tersedia" value={<span className="text-xl">{rupiahPenuh(peny.saldoTersedia)}</span>} tone="success" note={`Sudah dipotong fee ${FEE_PERSEN}%`} />
            <div className="card grid content-center gap-2 p-4"><form action={ajukanPencairan}><button className="btn-accent w-full" disabled={peny.saldoTersedia <= 0 || !peny.noRekening}>Ajukan pencairan</button></form>{!peny.noRekening && <Link href="/penyelenggara-panel/profil" className="text-xs text-blue-300">Isi rekening dulu →</Link>}</div>
          </div>
          {cair.length > 0 && <section className="card p-5"><h2 className="mb-2 font-bold">Riwayat pencairan</h2>{cair.map((c) => <div key={c.id} className="flex justify-between border-t border-slate-100 py-2 text-sm"><span>{tanggalPendek(c.waktu)}</span><span className="num">{rupiahPenuh(c.jumlah)}</span><StatusPill status={c.status} /></div>)}</section>}
        </>
      )}
      <section className="card overflow-x-auto p-0"><table className="tbl tbl-stack">
        <thead><tr><th>Tanggal</th><th>Kode</th><th>Acara</th><th>Metode</th><th>Nominal</th><th>Refund</th></tr></thead>
        <tbody>{trx.map((p) => <tr key={p.id}><td data-l="Tanggal">{tanggalPendek(p.createdAt)}</td><td data-l="Kode" className="font-mono text-xs">{p.kode}</td><td data-l="Acara">{p.acara.judul}</td><td data-l="Metode">{label(p.pembayaran?.metode)}</td><td data-l="Nominal" className="num">{rupiahPenuh(p.total)}</td><td data-l="Refund" className="num">{p.refund ? rupiahPenuh(p.refund) : "–"}</td></tr>)}</tbody>
      </table>{trx.length === 0 && <p className="p-6 text-center text-body">Belum ada transaksi.</p>}</section>
    </div>
  );
}
