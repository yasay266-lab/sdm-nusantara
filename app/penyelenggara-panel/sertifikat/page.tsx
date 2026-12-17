import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { Empty, Flash, PageHead } from "@/components/ui";
import { terbitkanSertifikatAksi } from "@/app/actions/penyelenggara";
import { tanggalPendek } from "@/lib/format";

export default async function SertifikatPanel({ searchParams }: { searchParams: Promise<{ pesan?: string; galat?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const sp = await searchParams;
  const now = await sekarang();
  const acara = await db.acara.findMany({ where: { penyelenggaraId: peny.id, adaSertifikat: true, status: { in: ["TERBIT", "SELESAI"] }, mulai: { lte: now } }, include: { pendaftaran: { where: { status: "LUNAS" }, include: { tiket: { include: { sertifikat: true } } } } }, orderBy: { mulai: "desc" } });
  return (
    <div className="grid gap-5">
      <PageHead title="Sertifikat" desc="Terbitkan e-sertifikat massal. Sertifikat bernomor unik dan bisa diverifikasi publik lewat QR." />
      <Flash pesan={sp.pesan} galat={sp.galat} />
      {acara.length === 0 ? <Empty title="Belum ada acara yang berlangsung">Sertifikat bisa diterbitkan setelah acara dimulai.</Empty> : (
        <div className="card overflow-x-auto"><table className="tbl tbl-stack">
          <thead><tr><th>Acara</th><th>Syarat</th><th>Memenuhi syarat</th><th>Sudah terbit</th><th></th></tr></thead>
          <tbody>{acara.map((a) => {
            const t = a.pendaftaran.flatMap((p) => p.tiket);
            const layak = a.sertifikatSemuaLunas ? t : t.filter((x) => x.checkInPada);
            const terbit = t.filter((x) => x.sertifikat).length;
            const sisa = layak.filter((x) => !x.sertifikat).length;
            return (
              <tr key={a.id}>
                <td data-l="Acara"><b>{a.judul}</b><div className="text-xs text-body">{tanggalPendek(a.mulai, a.zonaWaktu)}</div></td>
                <td data-l="Syarat" className="text-sm">{a.sertifikatSemuaLunas ? "Semua peserta lunas" : "Hadir (check-in)"}</td>
                <td data-l="Layak" className="num">{layak.length} / {t.length}</td>
                <td data-l="Terbit" className="num">{terbit}</td>
                <td><form action={terbitkanSertifikatAksi.bind(null, a.id)}><button className="btn-primary min-h-[40px] text-sm" disabled={!sisa}>{sisa ? `Terbitkan ${sisa}` : "Semua sudah terbit"}</button></form></td>
              </tr>);
          })}</tbody>
        </table></div>
      )}
    </div>
  );
}
