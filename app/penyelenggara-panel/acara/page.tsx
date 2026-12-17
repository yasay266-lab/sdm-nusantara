import Link from "next/link";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { Empty, PageHead, StatusPill } from "@/components/ui";
import { tanggalPendek } from "@/lib/format";
import { label } from "@/lib/constants";

export default async function AcaraSaya() {
  const { peny } = await wajibPenyelenggara();
  const list = await db.acara.findMany({ where: { penyelenggaraId: peny.id }, include: { jenisTiket: true, _count: { select: { pendaftaran: { where: { status: "LUNAS" } } } } }, orderBy: { mulai: "desc" } });
  return (
    <div>
      <PageHead title="Acara Saya"><Link href="/penyelenggara-panel/acara/baru" className="btn-accent">+ Buat acara</Link></PageHead>
      {list.length === 0 ? <Empty title="Belum ada acara" href="/penyelenggara-panel/acara/baru" cta="Buat acara pertama">Buat acara, atur tiket, lalu terbitkan ke katalog nasional.</Empty> : (
        <div className="card overflow-x-auto"><table className="tbl tbl-stack">
          <thead><tr><th>Acara</th><th>Tanggal</th><th>Format</th><th>Peserta lunas</th><th>Status</th></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id}>
              <td data-l="Acara"><Link href={`/penyelenggara-panel/acara/${a.id}`} className="font-semibold hover:text-primary">{a.judul}</Link></td>
              <td data-l="Tanggal" className="whitespace-nowrap">{tanggalPendek(a.mulai, a.zonaWaktu)}</td>
              <td data-l="Format">{label(a.format)}</td>
              <td data-l="Peserta" className="num">{a._count.pendaftaran} / {a.jenisTiket.reduce((s, t) => s + t.kuota, 0)}</td>
              <td data-l="Status"><StatusPill status={a.status} /></td>
            </tr>))}</tbody>
        </table></div>
      )}
    </div>
  );
}
