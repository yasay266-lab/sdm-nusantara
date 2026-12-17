import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { baseUrl } from "@/lib/url";
import { Sertifikat } from "@/components/sertifikat";
import { CetakTombol } from "@/components/cetak";
import { SalinTombol } from "@/components/salin";

export default async function LihatSertifikat({ params }: { params: Promise<{ id: string }> }) {
  const u = await wajibMasuk();
  const c = await db.sertifikat.findUnique({ where: { id: (await params).id }, include: { tiket: { include: { pendaftaran: true } } } });
  if (!c || c.tiket.pendaftaran.pesertaId !== u.id) notFound();
  const base = await baseUrl();
  return (
    <div className="grid gap-4">
      <div className="no-print flex flex-wrap gap-2"><CetakTombol /><SalinTombol teks={`Sertifikat ${c.nomor} atas nama ${c.nama}. Cek keaslian: ${base}/verifikasi?nomor=${encodeURIComponent(c.nomor)}`} label="Salin tautan verifikasi" /></div>
      <p className="no-print text-sm text-body">Untuk menyimpan sebagai PDF, tekan Cetak lalu pilih &quot;Simpan sebagai PDF&quot;, orientasi lanskap.</p>
      <Sertifikat c={c} baseUrl={base} />
    </div>
  );
}
