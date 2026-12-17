import Link from "next/link";
import { db } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { tanggalPendek } from "@/lib/format";
import { Empty } from "@/components/ui";

export default async function SertifikatSaya() {
  const u = await wajibMasuk();
  const list = await db.sertifikat.findMany({ where: { tiket: { pendaftaran: { pesertaId: u.id } } }, orderBy: { diterbitkanPada: "desc" } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold sm:text-3xl">Sertifikat</h1>
      {list.length === 0 ? <Empty title="Belum ada sertifikat" href="/akun/tiket" cta="Lihat tiket">Sertifikat terbit setelah Anda hadir dan penyelenggara menerbitkannya.</Empty> : (
        <div className="grid gap-3">
          {list.map((c) => (
            <Link key={c.id} href={`/akun/sertifikat/${c.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 hover:border-primary">
              <span><b>{c.judulAcara}</b><span className="block text-sm text-body">{c.penyelenggara} · {tanggalPendek(c.tanggalAcara)} · atas nama {c.nama}</span></span>
              <span className="font-mono text-sm">{c.nomor}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
