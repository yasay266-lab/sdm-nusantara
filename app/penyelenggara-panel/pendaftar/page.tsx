import Link from "next/link";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { Empty, Flash, PageHead, StatusPill } from "@/components/ui";
import { konfirmasiBayar, kirimPengumuman, tolakBayar } from "@/app/actions/penyelenggara";
import { MODE_BAYAR } from "@/lib/constants";
import { rupiahPenuh, waktuLengkap } from "@/lib/format";

export default async function Pendaftar({ searchParams }: { searchParams: Promise<{ acara?: string; status?: string; q?: string; pesan?: string; galat?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const sp = await searchParams;
  const acara = await db.acara.findMany({ where: { penyelenggaraId: peny.id }, orderBy: { mulai: "desc" }, select: { id: true, judul: true } });
  const list = await db.pendaftaran.findMany({
    where: {
      acara: { penyelenggaraId: peny.id }, ...(sp.acara ? { acaraId: sp.acara } : {}),
      ...(sp.status === "KONFIRMASI" ? { status: "MENUNGGU_BAYAR", klaimBayarPada: { not: null } } : sp.status ? { status: sp.status } : {}),
      ...(sp.q ? { OR: [{ namaSertifikat: { contains: sp.q, mode: "insensitive" } }, { email: { contains: sp.q, mode: "insensitive" } }, { kode: { contains: sp.q.toUpperCase() } }, { instansi: { contains: sp.q, mode: "insensitive" } }] } : {}),
    },
    include: { acara: { select: { judul: true, zonaWaktu: true } }, jenisTiket: true, tiket: true },
    orderBy: { createdAt: "desc" }, take: 500,
  });
  const qs = new URLSearchParams(Object.entries({ acara: sp.acara, status: sp.status, q: sp.q }).filter(([, v]) => v) as [string, string][]);
  const kembali = `/penyelenggara-panel/pendaftar${qs.size ? "?" + qs : ""}`;
  return (
    <div className="grid gap-5">
      <PageHead title="Pendaftar"><a href={`/api/pendaftar-csv${qs.size ? "?" + qs : ""}`} className="btn-outline">Unduh CSV</a></PageHead>
      <Flash pesan={sp.pesan} galat={sp.galat} />
      <form className="card grid gap-3 p-4 sm:grid-cols-4 sm:items-end">
        <label className="field sm:col-span-2"><span>Acara</span><select name="acara" defaultValue={sp.acara ?? ""}><option value="">Semua acara</option>{acara.map((a) => <option key={a.id} value={a.id}>{a.judul}</option>)}</select></label>
        <label className="field"><span>Status</span><select name="status" defaultValue={sp.status ?? ""}><option value="">Semua</option>{MODE_BAYAR === "manual" && <option value="KONFIRMASI">Perlu konfirmasi transfer</option>}<option value="LUNAS">Lunas</option><option value="MENUNGGU_BAYAR">Menunggu bayar</option><option value="REFUND">Refund</option><option value="DIBATALKAN">Dibatalkan</option><option value="KEDALUWARSA">Kedaluwarsa</option></select></label>
        <label className="field"><span>Cari</span><input name="q" defaultValue={sp.q} placeholder="Nama, email, kode" /></label>
        <button className="btn-primary sm:col-span-4 sm:w-fit">Terapkan</button>
      </form>
      {list.length === 0 ? <Empty title="Belum ada pendaftar">Pendaftar akan muncul di sini begitu ada yang mendaftar.</Empty> : (
        <div className="card overflow-x-auto"><table className="tbl tbl-stack">
          <thead><tr><th>Kode</th><th>Peserta</th><th>Acara</th><th>Tiket</th><th>Total</th><th>Status</th><th>Hadir</th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id} className={p.klaimBayarPada && p.status === "MENUNGGU_BAYAR" ? "bg-orange-950/30" : ""}>
              <td data-l="Kode" className="font-mono text-xs">{p.kode}</td>
              <td data-l="Peserta"><b>{p.namaSertifikat}</b><div className="text-xs text-body">{p.instansi}{p.jabatan ? ` · ${p.jabatan}` : ""}<br />{p.email} · {p.whatsapp}</div></td>
              <td data-l="Acara" className="max-w-[16rem]">{p.acara.judul}</td>
              <td data-l="Tiket">{p.jenisTiket.nama} × {p.jumlah}</td>
              <td data-l="Total" className="num whitespace-nowrap">{rupiahPenuh(p.total)}{p.kodePromo ? <div className="text-xs text-body">promo {p.kodePromo}</div> : null}</td>
              <td data-l="Status"><StatusPill status={p.status} />
                {p.status === "MENUNGGU_BAYAR" && p.klaimBayarPada && (
                  <div className="mt-2 grid gap-1"><span className="text-xs text-orange-300">Mengaku transfer {waktuLengkap(p.klaimBayarPada)}</span>
                    <div className="flex gap-1"><form action={konfirmasiBayar.bind(null, p.kode, kembali)}><button className="btn-primary min-h-[36px] px-3 text-xs">Konfirmasi lunas</button></form><form action={tolakBayar.bind(null, p.kode, kembali)}><button className="btn-outline min-h-[36px] px-3 text-xs">Belum masuk</button></form></div>
                  </div>
                )}
              </td>
              <td data-l="Hadir">{p.tiket.length ? `${p.tiket.filter((t) => t.checkInPada).length}/${p.tiket.length}` : "–"}</td>
            </tr>))}</tbody>
        </table></div>
      )}
      {sp.acara && (
        <form action={kirimPengumuman.bind(null, sp.acara)} className="card grid gap-3 p-5">
          <h2 className="text-lg font-bold">Kirim pengumuman ke semua peserta lunas</h2>
          <textarea name="isi" required minLength={10} maxLength={1000} placeholder="Mis. ruangan pindah ke Lantai 3, mohon datang 30 menit lebih awal." />
          <button className="btn-primary w-fit">Kirim lewat notifikasi, email, dan WhatsApp</button>
        </form>
      )}
      <p className="text-xs text-body">Data pribadi peserta hanya untuk keperluan acara ini. Jangan dibagikan ke pihak lain (UU Pelindungan Data Pribadi).</p>
      <Link href="/penyelenggara-panel/acara" className="sr-only">Kembali</Link>
    </div>
  );
}
