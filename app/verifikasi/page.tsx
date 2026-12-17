import type { Metadata } from "next";
import { verifikasiSertifikat } from "@/lib/services/operasional";
import { baseUrl } from "@/lib/url";
import { tanggal } from "@/lib/format";
import { Sertifikat } from "@/components/sertifikat";

export const metadata: Metadata = { title: "Cek keaslian sertifikat", description: "Periksa keaslian sertifikat pelatihan yang diterbitkan melalui SDM Nusantara." };
export const dynamic = "force-dynamic";

export default async function Verifikasi({ searchParams }: { searchParams: Promise<{ nomor?: string }> }) {
  const { nomor } = await searchParams;
  const c = nomor ? await verifikasiSertifikat(nomor) : null;
  return (
    <div className="wrap max-w-4xl py-10">
      <h1 className="text-3xl font-extrabold">Cek keaslian sertifikat</h1>
      <p className="mt-1 text-body">Perusahaan dan instansi bisa memakai halaman ini untuk memeriksa sertifikat pelamar atau pegawai.</p>
      <form className="mt-5 flex gap-2"><input name="nomor" defaultValue={nomor} placeholder="CERT/SDM/2026/00001" className="font-mono" aria-label="Nomor sertifikat" required /><button className="btn-primary">Periksa</button></form>
      {nomor && (c ? (
        <div className="mt-6 grid gap-4">
          <div className={`rounded-card border p-4 ${c.utuh ? "border-success bg-success-soft" : "border-danger bg-danger-soft"}`}>
            <b className={c.utuh ? "text-success" : "text-danger"}>{c.utuh ? "✓ Sertifikat asli" : "⚠ Data sertifikat tidak cocok dengan catatan"}</b>
            <p className="mt-1">Nomor <b className="font-mono">{c.nomor}</b> atas nama <b>{c.nama}</b> untuk {c.judulAcara} oleh {c.penyelenggara}, {tanggal(c.tanggalAcara)}.</p>
          </div>
          <Sertifikat c={c} baseUrl={await baseUrl()} />
        </div>
      ) : (
        <div className="mt-6 rounded-card border border-danger bg-danger-soft p-4"><b className="text-danger">Tidak ditemukan</b><p>Nomor {nomor} tidak terdaftar di SDM Nusantara. Periksa penulisannya atau hubungi penyelenggara.</p></div>
      ))}
    </div>
  );
}
