import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { pengguna } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { sisaKuota } from "@/lib/services/aturan";
import { FormDaftarAcara } from "@/components/form-daftar-acara";
import { rentangJam, tanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Daftar acara", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DaftarAcara({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tiket?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const u = await pengguna();
  if (!u) redirect(`/masuk?lanjut=${encodeURIComponent(`/acara/${slug}/daftar${sp.tiket ? `?tiket=${sp.tiket}` : ""}`)}`);
  const a = await db.acara.findUnique({ where: { slug }, include: { jenisTiket: { orderBy: { harga: "asc" } } } });
  const now = await sekarang();
  if (!a || a.status !== "TERBIT" || a.tersembunyi) notFound();
  if (a.mulai <= now) redirect(`/acara/${slug}?galat=${encodeURIComponent("Pendaftaran sudah ditutup.")}`);
  const tiket = a.jenisTiket.map((t) => ({ id: t.id, nama: t.nama, harga: t.harga, sisa: t.akhirJual && t.akhirJual < now ? 0 : sisaKuota(t) }));
  const awal = tiket.find((t) => t.id === sp.tiket && t.sisa > 0)?.id ?? tiket.find((t) => t.sisa > 0)?.id;
  if (!awal) redirect(`/acara/${slug}?galat=${encodeURIComponent("Kuota tiket sudah habis.")}`);
  return (
    <div className="wrap max-w-3xl py-8">
      <Link href={`/acara/${slug}`} className="text-sm text-primary">← Kembali ke detail acara</Link>
      <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{a.judul}</h1>
      <p className="text-body">{tanggal(a.mulai, a.zonaWaktu)} · {rentangJam(a.mulai, a.selesai, a.zonaWaktu)}</p>
      <ol className="my-6 grid grid-cols-3 gap-2 text-sm font-semibold">
        <li className="rounded-btn border border-primary bg-primary-soft/50 p-3 text-primary">1. Tiket & data peserta</li>
        <li className="rounded-btn border border-slate-200 bg-white p-3 text-body">2. Pembayaran</li>
        <li className="rounded-btn border border-slate-200 bg-white p-3 text-body">3. E-tiket</li>
      </ol>
      <FormDaftarAcara acaraId={a.id} tiket={tiket} awal={awal} user={{ nama: u.nama, email: u.email, telepon: u.telepon ?? "", instansi: u.instansi ?? "", jabatan: u.jabatan ?? "" }} />
    </div>
  );
}
