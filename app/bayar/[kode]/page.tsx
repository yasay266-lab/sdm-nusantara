import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { label, METODE_BAYAR, MODE_BAYAR } from "@/lib/constants";
import { rupiahPenuh, waktuLengkap } from "@/lib/format";
import { Flash } from "@/components/ui";
import { pilihMetode, simulasiBayar, sudahTransfer, batalkanPendaftaran } from "@/app/actions/publik";
import { SalinTombol } from "@/components/salin";

export const metadata: Metadata = { title: "Pembayaran", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Bayar({ params, searchParams }: { params: Promise<{ kode: string }>; searchParams: Promise<{ pesan?: string; galat?: string }> }) {
  const u = await wajibMasuk();
  const { kode } = await params;
  const sp = await searchParams;
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { acara: { include: { penyelenggara: true } }, jenisTiket: true, pembayaran: true } });
  if (!p || p.pesertaId !== u.id) notFound();
  if (p.status === "LUNAS") redirect(`/akun/tiket?baru=${kode}`);
  const peny = p.acara.penyelenggara;
  const aktif = p.status === "MENUNGGU_BAYAR";
  return (
    <div className="wrap max-w-3xl py-8">
      <ol className="mb-6 grid grid-cols-3 gap-2 text-sm font-semibold">
        <li className="rounded-btn bg-success-soft p-3 text-success">1. Tiket & data ✓</li>
        <li className="rounded-btn border border-primary bg-primary-soft/50 p-3 text-primary">2. Pembayaran</li>
        <li className="rounded-btn border border-slate-200 bg-white p-3 text-body">3. E-tiket</li>
      </ol>
      <Flash pesan={sp.pesan} galat={sp.galat} />
      <div className="grid gap-5">
        <div className="card grid gap-2 p-5">
          <div className="text-sm text-body">Pendaftaran <span className="font-mono">{p.kode}</span></div>
          <h1 className="text-xl font-extrabold">{p.acara.judul}</h1>
          <div className="flex justify-between text-sm"><span>{p.jenisTiket.nama} × {p.jumlah}</span><span className="num">{rupiahPenuh(p.subtotal)}</span></div>
          {p.diskon > 0 && <div className="flex justify-between text-sm text-success"><span>Diskon {p.kodePromo}</span><span className="num">− {rupiahPenuh(p.diskon)}</span></div>}
          <div className="flex items-end justify-between border-t border-slate-200 pt-2"><b>Total bayar</b><span className="num font-heading text-2xl font-extrabold">{rupiahPenuh(p.total)}</span></div>
        </div>

        {!aktif ? (
          <div className="card p-5"><p>Tagihan ini berstatus <b>{label(p.status)}</b>.</p><Link href={`/acara/${p.acara.slug}`} className="btn-primary mt-3">Daftar ulang</Link></div>
        ) : MODE_BAYAR === "manual" ? (
          <div className="card grid gap-4 p-5">
            <h2 className="text-lg font-bold">Transfer ke rekening penyelenggara</h2>
            {peny.noRekening ? (
              <div className="grid gap-1 rounded-btn bg-slate-50 p-4">
                <span className="text-sm text-body">{peny.bank} a.n. {peny.atasNama}</span>
                <span className="num font-mono text-2xl font-bold tracking-wide">{peny.noRekening}</span>
                <span className="text-sm">Nominal tepat: <b className="num">{rupiahPenuh(p.total)}</b>. Tulis berita transfer: <b className="font-mono">{p.kode}</b></span>
                <div className="mt-2 flex gap-2"><SalinTombol teks={peny.noRekening} label="Salin nomor rekening" /></div>
              </div>
            ) : (
              <p className="rounded-btn bg-accent-soft p-4 text-sm">Penyelenggara belum mengisi rekening. Hubungi penyelenggara atau tunggu informasi melalui email.</p>
            )}
            {p.batasBayar && <p className="text-sm">Bayar sebelum <b>{waktuLengkap(p.batasBayar)}</b>. Kursi Anda dikunci sampai batas itu.</p>}
            {p.klaimBayarPada ? (
              <p className="rounded-btn bg-primary-soft p-4 text-sm text-primary">Anda sudah mengonfirmasi transfer pada {waktuLengkap(p.klaimBayarPada)}. Penyelenggara sedang memeriksa; e-tiket terbit otomatis setelah dikonfirmasi.</p>
            ) : (
              <form action={sudahTransfer.bind(null, p.kode)}><button className="btn-accent w-full" disabled={!peny.noRekening}>Saya sudah transfer</button></form>
            )}
          </div>
        ) : (
          <div className="card grid gap-4 p-5">
            <h2 className="text-lg font-bold">Pilih metode pembayaran</h2>
            <form action={pilihMetode.bind(null, p.kode)} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {METODE_BAYAR.map((m) => <button key={m} name="metode" value={m} className={p.pembayaran?.metode === m ? "btn-primary" : "btn-outline"}>{label(m)}</button>)}
            </form>
            <div className="grid gap-1 rounded-btn bg-slate-50 p-4">
              <span className="text-sm text-body">{p.pembayaran?.metode === "QRIS" ? "Kode QRIS" : p.pembayaran?.metode?.startsWith("VA") ? "Nomor Virtual Account" : "Nomor tagihan e-wallet"}</span>
              <span className="num font-mono text-2xl font-bold tracking-wide">{p.pembayaran?.nomorBayar}</span>
              {p.batasBayar && <span className="text-sm">Bayar sebelum <b>{waktuLengkap(p.batasBayar)}</b>.</span>}
            </div>
            <p className="rounded-btn bg-accent-soft p-3 text-sm">Mode uji coba: nomor di atas tiruan. Tekan tombol di bawah untuk mensimulasikan pembayaran berhasil.</p>
            <form action={simulasiBayar.bind(null, p.kode)}><button className="btn-accent w-full">Simulasikan pembayaran berhasil</button></form>
          </div>
        )}
        {aktif && (
          <div className="flex flex-wrap justify-between gap-2">
            <Link href="/akun/tiket" className="btn-ghost">Bayar nanti</Link>
            <form action={batalkanPendaftaran.bind(null, p.kode)}><button className="btn-ghost text-danger">Batalkan pendaftaran</button></form>
          </div>
        )}
      </div>
    </div>
  );
}
