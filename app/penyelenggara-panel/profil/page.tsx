import Link from "next/link";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { Flash, PageHead } from "@/components/ui";
import { simpanProfil } from "@/app/actions/penyelenggara";
import { label, MODE_BAYAR } from "@/lib/constants";

export default async function Profil({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const provinsi = await db.provinsi.findMany({ orderBy: { nama: "asc" } });
  return (
    <div className="grid gap-5">
      <PageHead title="Profil & Rekening" desc={<>{peny.nama} · {label(peny.jenis)} · <Link href={`/penyelenggara/${peny.slug}`} className="text-blue-300">lihat halaman publik</Link></>} />
      <Flash pesan={(await searchParams).pesan} />
      <form action={simpanProfil} className="grid gap-5">
        <section className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-lg font-bold sm:col-span-2">Profil lembaga</h2>
          <label className="field sm:col-span-2"><span>Deskripsi lembaga</span><textarea name="deskripsi" rows={4} defaultValue={peny.deskripsi} /></label>
          <label className="field"><span>Provinsi</span><select name="provinsiId" defaultValue={peny.provinsiId ?? ""}><option value="">Pilih</option>{provinsi.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></label>
          <label className="field"><span>Kota</span><input name="kota" defaultValue={peny.kota} /></label>
          <label className="field"><span>NIB</span><input name="nib" defaultValue={peny.nib ?? ""} inputMode="numeric" /></label>
        </section>
        <section className="card grid gap-4 p-5 sm:grid-cols-3">
          <h2 className="text-lg font-bold sm:col-span-3">Rekening bank</h2>
          <p className="text-sm text-body sm:col-span-3">{MODE_BAYAR === "manual" ? "Rekening ini ditampilkan ke peserta untuk transfer pembayaran acara berbayar." : "Rekening tujuan pencairan dana."} Pastikan nama sesuai buku tabungan.</p>
          <label className="field"><span>Bank</span><input name="bank" defaultValue={peny.bank ?? ""} placeholder="BCA / Mandiri / BRI / BNI" /></label>
          <label className="field"><span>Nomor rekening</span><input name="noRekening" defaultValue={peny.noRekening ?? ""} inputMode="numeric" /></label>
          <label className="field"><span>Atas nama</span><input name="atasNama" defaultValue={peny.atasNama ?? ""} /></label>
        </section>
        <button className="btn-primary w-fit">Simpan</button>
      </form>
    </div>
  );
}
