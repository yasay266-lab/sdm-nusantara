import Link from "next/link";
import { db } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { isiQr, persenRefund, nilaiRefund } from "@/lib/services/aturan";
import { label } from "@/lib/constants";
import { rentangJam, rupiahPenuh, tanggal, waktuLengkap } from "@/lib/format";
import { Empty, Flash, StatusPill } from "@/components/ui";
import { Qr } from "@/components/qr";
import { batalkanPendaftaran, ubahNamaTiket } from "@/app/actions/publik";
import { KonfirmasiTombol } from "@/components/konfirmasi";

export const dynamic = "force-dynamic";

export default async function TiketSaya({ searchParams }: { searchParams: Promise<{ tab?: string; baru?: string; pesan?: string; galat?: string }> }) {
  const u = await wajibMasuk();
  const sp = await searchParams;
  const now = await sekarang();
  const semua = await db.pendaftaran.findMany({ where: { pesertaId: u.id }, include: { acara: { include: { provinsi: true } }, jenisTiket: true, tiket: { include: { sertifikat: true } } }, orderBy: { createdAt: "desc" } });
  const tab = sp.tab ?? "mendatang";
  const grup = {
    mendatang: semua.filter((p) => ["LUNAS", "MENUNGGU_BAYAR"].includes(p.status) && p.acara.selesai >= now && p.acara.status !== "DIBATALKAN"),
    selesai: semua.filter((p) => p.status === "LUNAS" && (p.acara.selesai < now || p.acara.status === "SELESAI")),
    batal: semua.filter((p) => ["DIBATALKAN", "KEDALUWARSA", "REFUND"].includes(p.status)),
  };
  const list = grup[tab as keyof typeof grup] ?? grup.mendatang;
  const baru = sp.baru ? semua.find((p) => p.kode === sp.baru) : null;
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold sm:text-3xl">Tiket Saya</h1>
      {baru && baru.status === "LUNAS" && <Flash pesan={`Pendaftaran ${baru.kode} berhasil! E-tiket di bawah juga sudah dikirim ke ${baru.email}.`} />}
      <Flash pesan={sp.pesan} galat={sp.galat} />
      <div className="mb-4 flex flex-wrap gap-2">
        {([["mendatang", "Mendatang"], ["selesai", "Selesai"], ["batal", "Dibatalkan"]] as const).map(([k, l]) => (
          <Link key={k} href={`/akun/tiket?tab=${k}`} className={tab === k ? "btn-primary" : "btn-outline"}>{l} ({grup[k].length})</Link>
        ))}
      </div>
      {list.length === 0 ? <Empty title="Belum ada tiket di sini" href="/acara" cta="Jelajahi acara">Temukan pelatihan yang cocok untuk Anda.</Empty> : (
        <div className="grid gap-5">
          {await Promise.all(list.map(async (p) => {
            const a = p.acara;
            const persen = p.status === "LUNAS" ? persenRefund(a.mulai, now) : 0;
            const bisaBatal = ["LUNAS", "MENUNGGU_BAYAR"].includes(p.status) && a.mulai > now && !p.tiket.some((t) => t.checkInPada);
            return (
              <article key={p.id} className="card grid gap-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><StatusPill status={p.status} />{p.klaimBayarPada && p.status === "MENUNGGU_BAYAR" && <span className="text-xs text-primary">Menunggu konfirmasi penyelenggara</span>}<span className="font-mono text-xs text-body">{p.kode}</span></div>
                    <Link href={`/acara/${a.slug}`} className="mt-1 block font-heading text-lg font-bold hover:text-primary">{a.judul}</Link>
                    <div className="text-sm text-body">{tanggal(a.mulai, a.zonaWaktu)} · {rentangJam(a.mulai, a.selesai, a.zonaWaktu)}<br />{a.format === "DARING" ? "Daring" : `${a.alamat}, ${a.kota}`}</div>
                    {p.status === "LUNAS" && a.format !== "LURING" && a.linkDaring && <a href={a.linkDaring} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-primary">Tautan acara daring →</a>}
                  </div>
                  <div className="text-right text-sm"><div>{p.jenisTiket.nama} × {p.jumlah}</div><div className="num font-bold">{rupiahPenuh(p.total)}</div>{p.refund > 0 && <div className="text-success">Refund {rupiahPenuh(p.refund)}</div>}</div>
                </div>
                {p.status === "MENUNGGU_BAYAR" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-btn bg-accent-soft p-3 text-sm"><span>Bayar sebelum {p.batasBayar ? waktuLengkap(p.batasBayar) : "-"}</span><Link href={`/bayar/${p.kode}`} className="btn-accent">Lanjutkan pembayaran</Link></div>
                )}
                {p.status === "LUNAS" && (
                  <div className="grid gap-3">
                    {await Promise.all(p.tiket.map(async (t) => (
                      <div key={t.id} className="grid items-center gap-4 rounded-card border-2 border-dashed border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                        <div className="grid gap-1">
                          <span className="text-sm text-body">Pemegang tiket</span>
                          <b className="text-lg">{t.namaPemegang}</b>
                          <span className="font-mono text-sm">Kode: <b>{t.kode}</b></span>
                          {t.checkInPada ? <span className="text-sm text-success">✓ Hadir, check-in {waktuLengkap(t.checkInPada, a.zonaWaktu)}</span> : <span className="text-sm text-body">Tunjukkan QR ini ke petugas saat check-in.</span>}
                          {t.sertifikat && <Link href={`/akun/sertifikat/${t.sertifikat.id}`} className="text-sm font-semibold text-primary">Lihat sertifikat →</Link>}
                          {!t.sertifikat && !t.checkInPada && (
                            <details className="text-sm"><summary className="cursor-pointer text-primary">Ubah nama pemegang</summary>
                              <form action={ubahNamaTiket.bind(null, t.id)} className="mt-2 flex gap-2"><input name="nama" defaultValue={t.namaPemegang} required minLength={3} /><button className="btn-outline">Simpan</button></form>
                            </details>
                          )}
                        </div>
                        <Qr text={isiQr(t.kode)} label={`QR tiket ${t.kode}`} />
                      </div>
                    )))}
                  </div>
                )}
                {bisaBatal && (
                  <KonfirmasiTombol action={batalkanPendaftaran.bind(null, p.kode)} label="Batalkan pendaftaran"
                    pesan={p.status === "LUNAS" ? `Acara ${Math.ceil((+a.mulai - +now) / 864e5)} hari lagi. Refund Anda ${persen}% (${rupiahPenuh(nilaiRefund(p.total, persen))}). Lanjutkan?` : "Tagihan yang belum dibayar akan dibatalkan. Lanjutkan?"} />
                )}
                {p.status !== "LUNAS" && p.status !== "MENUNGGU_BAYAR" && <p className="text-sm text-body">Status: {label(p.status)}.</p>}
              </article>
            );
          }))}
        </div>
      )}
    </div>
  );
}
