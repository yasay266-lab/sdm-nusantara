import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { Flash, Kpi, PageHead, StatusPill } from "@/components/ui";
import { KonfirmasiTombol } from "@/components/konfirmasi";
import { batalkanAcaraAksi, duplikatAcara, hapusDraf, hapusPromo, tambahPromo, terbitkanDraf } from "@/app/actions/penyelenggara";
import { label } from "@/lib/constants";
import { rentangJam, rupiah, rupiahPenuh, tanggal, tanggalPendek } from "@/lib/format";

export default async function KelolaAcara({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string; galat?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const sp = await searchParams;
  const a = await db.acara.findUnique({ where: { id: (await params).id }, include: { jenisTiket: true, kodePromo: true, pendaftaran: { include: { tiket: true } }, kategori: true } });
  if (!a || a.penyelenggaraId !== peny.id) notFound();
  const now = await sekarang();
  const lunas = a.pendaftaran.filter((p) => p.status === "LUNAS");
  const tiket = lunas.flatMap((p) => p.tiket);
  const aktif = !["DIBATALKAN", "SELESAI"].includes(a.status);
  const tunggu = await db.daftarTunggu.count({ where: { jenisTiket: { acaraId: a.id }, status: "MENUNGGU" } });
  return (
    <div className="grid gap-6">
      <Link href="/penyelenggara-panel/acara" className="text-sm text-blue-300">← Acara Saya</Link>
      <PageHead title={a.judul} desc={<>{tanggal(a.mulai, a.zonaWaktu)} · {rentangJam(a.mulai, a.selesai, a.zonaWaktu)} · {label(a.format)} · <StatusPill status={a.status} /></>}>
        {aktif && <Link href={`/penyelenggara-panel/acara/${a.id}/ubah`} className="btn-outline">Ubah</Link>}
        <Link href={`/acara/${a.slug}`} className="btn-outline">Lihat halaman publik</Link>
        <form action={duplikatAcara.bind(null, a.id)}><button className="btn-outline">Duplikat</button></form>
        {["DRAF", "DITOLAK"].includes(a.status) && <form action={terbitkanDraf.bind(null, a.id)}><button className="btn-accent">Terbitkan</button></form>}
      </PageHead>
      <Flash pesan={sp.pesan} galat={sp.galat} />
      {a.status === "DITOLAK" && <Flash galat={`Ditolak admin: ${a.alasanPenolakan ?? "-"}. Perbaiki lalu terbitkan ulang.`} />}
      {a.tersembunyi && <Flash galat="Acara disembunyikan sementara karena laporan pengguna, menunggu tinjauan admin." />}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Peserta lunas" value={`${tiket.length} / ${a.jenisTiket.reduce((s, t) => s + t.kuota, 0)}`} />
        <Kpi label="Menunggu bayar" value={a.pendaftaran.filter((p) => p.status === "MENUNGGU_BAYAR").length} tone="accent" />
        <Kpi label="Pendapatan" value={<span className="text-xl">{rupiahPenuh(lunas.reduce((s, p) => s + p.total - p.refund, 0))}</span>} />
        <Kpi label="Hadir" value={a.mulai < now ? `${tiket.filter((t) => t.checkInPada).length} / ${tiket.length}` : "–"} note={tunggu ? `${tunggu} orang di daftar tunggu` : undefined} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/penyelenggara-panel/pendaftar?acara=${a.id}`} className="btn-primary">Lihat pendaftar</Link>
        <Link href={`/penyelenggara-panel/checkin?acara=${a.id}`} className="btn-outline">Buka check-in</Link>
        <Link href="/penyelenggara-panel/sertifikat" className="btn-outline">Sertifikat</Link>
      </div>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">Tiket</h2>
        <table className="tbl tbl-stack"><thead><tr><th>Jenis</th><th>Harga</th><th>Terjual</th><th>Kuota</th></tr></thead>
          <tbody>{a.jenisTiket.map((t) => <tr key={t.id}><td data-l="Jenis">{t.nama}</td><td data-l="Harga" className="num">{rupiah(t.harga)}</td><td data-l="Terjual" className="num">{t.terjual}</td><td data-l="Kuota" className="num">{t.kuota}</td></tr>)}</tbody></table>
        <p className="mt-2 text-xs text-body">Terjual termasuk pendaftar yang kursinya sedang dikunci menunggu pembayaran.</p>
      </section>
      {aktif && (
        <section className="card grid gap-4 p-5">
          <h2 className="text-lg font-bold">Kode promo</h2>
          {a.kodePromo.length > 0 && (
            <table className="tbl tbl-stack"><thead><tr><th>Kode</th><th>Diskon</th><th>Terpakai</th><th>Berlaku s.d.</th><th></th></tr></thead>
              <tbody>{a.kodePromo.map((k) => <tr key={k.id}><td data-l="Kode" className="font-mono">{k.kode}</td><td data-l="Diskon">{k.tipe === "PERSEN" ? `${k.nilai}%` : rupiahPenuh(k.nilai)}</td><td data-l="Terpakai" className="num">{k.terpakai} / {k.kuota}</td><td data-l="Berlaku">{tanggalPendek(k.berlakuHingga, a.zonaWaktu)}</td><td><form action={hapusPromo.bind(null, k.id)}><button className="text-sm text-danger">Hapus</button></form></td></tr>)}</tbody></table>
          )}
          <form action={tambahPromo.bind(null, a.id)} className="grid gap-3 sm:grid-cols-5 sm:items-end">
            <label className="field"><span>Kode</span><input name="kode" required placeholder="HEMAT20" className="uppercase" /></label>
            <label className="field"><span>Tipe</span><select name="tipe"><option value="PERSEN">Persen</option><option value="NOMINAL">Nominal Rp</option></select></label>
            <label className="field"><span>Nilai</span><input name="nilai" type="number" min={1} required /></label>
            <label className="field"><span>Kuota</span><input name="kuota" type="number" min={1} defaultValue={50} required /></label>
            <label className="field"><span>Berlaku s.d.</span><input name="berlakuHingga" type="date" required /></label>
            <button className="btn-primary sm:col-span-5 sm:w-fit">Tambah kode promo</button>
          </form>
        </section>
      )}
      {aktif && a.status !== "DRAF" && (
        <section className="card grid gap-3 border-danger/50 p-5">
          <h2 className="text-lg font-bold text-danger">Batalkan acara</h2>
          <p className="text-sm text-body">Semua peserta lunas mendapat notifikasi dan refund 100%. Tindakan ini tidak bisa dibatalkan.</p>
          <form action={batalkanAcaraAksi.bind(null, a.id)} className="grid gap-2">
            <label className="field"><span>Alasan (dikirim ke peserta)</span><input name="alasan" required minLength={5} /></label>
            <button className="btn-danger w-fit">Batalkan acara ini</button>
          </form>
        </section>
      )}
      {a.status === "DRAF" && (
        <KonfirmasiTombol action={hapusDraf.bind(null, a.id)} label="Hapus draf" pesan="Draf akan dihapus permanen." />
      )}
    </div>
  );
}
