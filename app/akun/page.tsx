import Link from "next/link";
import { db } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { includeKartu } from "@/lib/services/katalog";
import { pemeliharaan } from "@/lib/services/operasional";
import { parseJson } from "@/lib/utils";
import { Kpi } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { tanggal, rentangJam } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AkunBeranda() {
  await pemeliharaan();
  const u = await wajibMasuk();
  const now = await sekarang();
  const [regs, nSert, tagihan] = await Promise.all([
    db.pendaftaran.findMany({ where: { pesertaId: u.id, status: "LUNAS" }, include: { acara: true, tiket: true } }),
    db.sertifikat.count({ where: { tiket: { pendaftaran: { pesertaId: u.id } } } }),
    db.pendaftaran.findMany({ where: { pesertaId: u.id, status: "MENUNGGU_BAYAR" }, include: { acara: true } }),
  ]);
  const jp = regs.filter((r) => r.tiket.some((t) => t.checkInPada)).reduce((s, r) => s + r.acara.jamPelajaran, 0);
  const berikut = regs.map((r) => r.acara).filter((a) => a.mulai > now && a.status === "TERBIT").sort((a, b) => +a.mulai - +b.mulai)[0];
  const minat = parseJson<string[]>(u.minat, []);
  const sudah = regs.map((r) => r.acaraId);
  const rekom = await db.acara.findMany({
    where: { status: "TERBIT", tersembunyi: false, mulai: { gt: now }, id: { notIn: sudah }, OR: [...(minat.length ? [{ kategori: { slug: { in: minat } } }] : []), ...(u.provinsiId ? [{ provinsiId: u.provinsiId }] : []), { format: "DARING" }] },
    include: includeKartu, orderBy: { mulai: "asc" }, take: 3,
  });
  const jamWib = (now.getUTCHours() + 7) % 24;
  const sapa = jamWib < 11 ? "Selamat pagi" : jamWib < 15 ? "Selamat siang" : jamWib < 18 ? "Selamat sore" : "Selamat malam";
  return (
    <div className="grid gap-6">
      <div><h1 className="text-2xl font-extrabold sm:text-3xl">{sapa}, {u.nama.split(" ")[0]}</h1><p className="text-body">Ringkasan pelatihan Anda.</p></div>
      {tagihan.length > 0 && (
        <div className="rounded-card border border-accent bg-accent-soft p-4">
          <b>Ada {tagihan.length} tagihan menunggu pembayaran.</b>
          <ul className="mt-1 text-sm">{tagihan.map((t) => <li key={t.id}><Link className="font-semibold text-primary" href={`/bayar/${t.kode}`}>{t.acara.judul} →</Link></li>)}</ul>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Acara diikuti" value={regs.length} />
        <Kpi label="Jam pelajaran tercatat" value={jp} note="Dari acara yang Anda hadiri" />
        <Kpi label="Sertifikat" value={nSert} />
        <Kpi label="Acara berikutnya" value={<span className="text-lg">{berikut ? tanggal(berikut.mulai, berikut.zonaWaktu).split(", ")[1] : "–"}</span>} note={berikut ? `${berikut.judul.slice(0, 50)} · ${rentangJam(berikut.mulai, berikut.selesai, berikut.zonaWaktu)}` : "Belum ada"} />
      </div>
      <section>
        <div className="mb-3 flex items-end justify-between"><h2 className="text-xl font-bold">Rekomendasi untuk Anda</h2><Link href="/akun/notifikasi" className="text-sm text-primary">Atur minat</Link></div>
        <p className="mb-3 text-sm text-body">Berdasarkan minat kategori{u.provinsiId ? ", provinsi Anda," : ""} dan acara daring.</p>
        {rekom.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{rekom.map((a) => <EventCard key={a.id} a={a} now={now} />)}</div> : <p className="text-body">Belum ada rekomendasi. <Link href="/acara" className="text-primary">Jelajahi semua acara</Link>.</p>}
      </section>
    </div>
  );
}
