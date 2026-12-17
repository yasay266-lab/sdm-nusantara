import Link from "next/link";
import { db } from "@/lib/db";
import { relatif } from "@/lib/format";
import { parseJson } from "@/lib/utils";
import { sekarang } from "@/lib/services/jam";
import { simpanPengaturan, tandaiDibaca } from "@/app/actions/notifikasi";
import type { User } from "@prisma/client";

const WARNA: Record<string, string> = { KRITIS: "bg-danger", TINDAKAN: "bg-accent", PELUANG: "bg-success", INFO: "bg-slate-400" };
const LABEL: Record<string, string> = { KRITIS: "Kritis", TINDAKAN: "Perlu tindakan", PELUANG: "Peluang", INFO: "Informasi" };

export async function HalamanNotifikasi({ u, minatPeserta }: { u: User; minatPeserta?: boolean }) {
  const [list, kategori, provinsi, now] = await Promise.all([
    db.notifikasi.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.kategori.findMany({ orderBy: { id: "asc" } }),
    db.provinsi.findMany({ orderBy: { nama: "asc" } }),
    sekarang(),
  ]);
  const minat = parseJson<string[]>(u.minat, []);
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section>
        <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-extrabold sm:text-3xl">Notifikasi</h1><form action={tandaiDibaca}><button className="btn-ghost text-sm">Tandai semua dibaca</button></form></div>
        <div className="card divide-y divide-slate-100">
          {list.length === 0 && <p className="p-6 text-center text-body">Belum ada notifikasi.</p>}
          {list.map((n) => (
            <div key={n.id} className={`flex gap-3 p-4 ${n.dibaca ? "" : "bg-primary-soft/30"}`}>
              <span className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${WARNA[n.tingkat]}`} aria-hidden />
              <div className="grid gap-0.5"><span className="text-xs font-semibold text-body">{LABEL[n.tingkat]} · {relatif(n.createdAt, now)}</span><b>{n.judul}</b><span className="text-sm text-body">{n.konteks}</span>{n.aksiUrl && <Link href={n.aksiUrl} className="text-sm font-semibold text-primary">{n.aksiLabel ?? "Buka"} →</Link>}</div>
            </div>
          ))}
        </div>
      </section>
      <form action={simpanPengaturan} className="card grid h-fit gap-4 p-5">
        <h2 className="text-lg font-bold">Pengaturan notifikasi</h2>
        <fieldset className="grid gap-2"><legend className="mb-1 text-sm font-semibold text-body">Kirim juga lewat</legend>
          <label className="flex items-center gap-2 font-normal text-dark"><input type="checkbox" name="notifEmail" defaultChecked={u.notifEmail} /> Email ({u.email})</label>
          <label className="flex items-center gap-2 font-normal text-dark"><input type="checkbox" name="notifWa" defaultChecked={u.notifWa} /> WhatsApp ({u.telepon ?? "belum diisi"})</label>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <label className="field"><span>Jam tenang mulai</span><select name="jamTenangMulai" defaultValue={u.jamTenangMulai ?? ""}><option value="">Tidak ada</option>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, "0")}.00</option>)}</select></label>
          <label className="field"><span>sampai</span><select name="jamTenangSelesai" defaultValue={u.jamTenangSelesai ?? ""}><option value="">Tidak ada</option>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, "0")}.00</option>)}</select></label>
        </div>
        <p className="-mt-2 text-xs text-body">Selama jam tenang (WIB), email/WA ditunda kecuali pemberitahuan kritis seperti acara dibatalkan.</p>
        {minatPeserta && (
          <>
            <label className="field"><span>Provinsi Anda</span><select name="provinsiId" defaultValue={u.provinsiId ?? ""}><option value="">Pilih provinsi</option>{provinsi.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></label>
            <fieldset className="grid gap-1"><legend className="mb-1 text-sm font-semibold text-body">Minat kategori (untuk rekomendasi)</legend>
              {kategori.map((k) => <label key={k.id} className="flex items-center gap-2 font-normal text-dark"><input type="checkbox" name="minat" value={k.slug} defaultChecked={minat.includes(k.slug)} /> {k.nama}</label>)}
            </fieldset>
          </>
        )}
        <button className="btn-primary">Simpan pengaturan</button>
      </form>
    </div>
  );
}
