import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { Empty, PageHead } from "@/components/ui";
import { Pemindai } from "@/components/pemindai";
import { checkInAksi } from "@/app/actions/penyelenggara";
import { tanggalPendek } from "@/lib/format";

export default async function CheckIn({ searchParams }: { searchParams: Promise<{ acara?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const now = await sekarang();
  const acara = await db.acara.findMany({ where: { penyelenggaraId: peny.id, status: { in: ["TERBIT", "SELESAI"] }, selesai: { gte: new Date(+now - 7 * 864e5) } }, orderBy: { mulai: "asc" } });
  const sp = await searchParams;
  const pilih = acara.find((a) => a.id === sp.acara) ?? acara.find((a) => a.selesai >= now) ?? acara[0];
  if (!pilih) return <div><PageHead title="Check-in" /><Empty title="Tidak ada acara untuk check-in">Check-in tersedia untuk acara yang terbit dan belum lewat lebih dari 7 hari.</Empty></div>;
  const [hadir, total] = await Promise.all([
    db.tiket.count({ where: { checkInPada: { not: null }, pendaftaran: { acaraId: pilih.id, status: "LUNAS" } } }),
    db.tiket.count({ where: { pendaftaran: { acaraId: pilih.id, status: "LUNAS" } } }),
  ]);
  return (
    <div className="grid gap-5">
      <PageHead title="Check-in peserta" desc="Pindai QR di e-tiket peserta. QR palsu, tiket ganda, atau tiket acara lain otomatis ditolak." />
      <form className="flex flex-wrap gap-2"><select name="acara" defaultValue={pilih.id} className="max-w-xl">{acara.map((a) => <option key={a.id} value={a.id}>{tanggalPendek(a.mulai, a.zonaWaktu)} · {a.judul}</option>)}</select><button className="btn-outline">Pilih</button></form>
      <div className="card grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <Pemindai aksi={checkInAksi.bind(null, pilih.id)} />
        <div className="rounded-card bg-slate-50 p-4 text-center"><div className="text-sm text-body">Sudah hadir</div><div className="num font-heading text-4xl font-extrabold">{hadir}<span className="text-xl text-body"> / {total}</span></div><p className="mt-1 text-xs text-body">Muat ulang halaman untuk angka terbaru.</p></div>
      </div>
    </div>
  );
}
