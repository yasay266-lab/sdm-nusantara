import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { cariAcara, type Filter } from "@/lib/services/katalog";
import { pemeliharaan } from "@/lib/services/operasional";
import { EventCard } from "@/components/event-card";
import { Empty } from "@/components/ui";
import { FORMAT_ACARA, JENIS_ACARA, TINGKAT, label } from "@/lib/constants";

export const metadata: Metadata = { title: "Jelajahi pelatihan, seminar, dan workshop SDM", description: "Cari acara pengembangan SDM per kategori, provinsi, format, dan harga." };
export const dynamic = "force-dynamic";

export default async function Katalog({ searchParams }: { searchParams: Promise<Filter> }) {
  await pemeliharaan();
  const f = await searchParams;
  const [{ items, total, hal, halaman, now }, kategori, provinsi] = await Promise.all([cariAcara(f), db.kategori.findMany({ orderBy: { id: "asc" } }), db.provinsi.findMany({ orderBy: { nama: "asc" } })]);
  const url = (ubah: Partial<Filter>) => {
    const q = new URLSearchParams(Object.entries({ ...f, hal: undefined, ...ubah }).filter(([, v]) => v) as [string, string][]);
    return `/acara${q.size ? "?" + q : ""}`;
  };
  const chip = (k: keyof Filter, v: string, l: string) => (
    <Link key={k + v} href={url({ [k]: f[k] === v ? undefined : v })} className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-sm ${f[k] === v ? "border-primary bg-primary text-white" : "border-slate-300 bg-white hover:border-primary"}`}>{l}</Link>
  );
  return (
    <div className="wrap grid gap-6 py-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="card h-fit p-4 lg:sticky lg:top-24">
        <form className="grid gap-3">
          <h2 className="text-lg font-bold">Filter</h2>
          <label className="field"><span>Kata kunci</span><input name="q" defaultValue={f.q} placeholder="Judul, penyelenggara, pembicara" /></label>
          <label className="field"><span>Provinsi</span>
            <select name="provinsi" defaultValue={f.provinsi ?? ""}><option value="">Semua provinsi</option><option value="daring">Daring / hybrid</option>{provinsi.map((p) => <option key={p.id} value={p.slug}>{p.nama}</option>)}</select>
          </label>
          <label className="field"><span>Kategori</span>
            <select name="kategori" defaultValue={f.kategori ?? ""}><option value="">Semua kategori</option>{kategori.map((k) => <option key={k.id} value={k.slug}>{k.nama}</option>)}</select>
          </label>
          <label className="field"><span>Tingkat</span>
            <select name="tingkat" defaultValue={f.tingkat ?? ""}><option value="">Semua tingkat</option>{TINGKAT.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select>
          </label>
          {["jenis", "format", "harga", "urut"].map((k) => f[k as keyof Filter] ? <input key={k} type="hidden" name={k} value={f[k as keyof Filter]} /> : null)}
          <label className="flex items-center gap-2 text-sm font-normal text-dark"><input type="checkbox" name="lalu" value="1" defaultChecked={!!f.lalu} /> Tampilkan acara yang sudah lewat</label>
          <button className="btn-primary">Terapkan</button>
          <Link href="/acara" className="btn-ghost text-sm">Hapus semua filter</Link>
        </form>
        <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4">
          <div><div className="mb-2 text-sm font-semibold text-body">Jenis</div><div className="flex flex-wrap gap-2">{JENIS_ACARA.map((j) => chip("jenis", j, label(j)))}</div></div>
          <div><div className="mb-2 text-sm font-semibold text-body">Format</div><div className="flex flex-wrap gap-2">{FORMAT_ACARA.map((j) => chip("format", j, label(j)))}</div></div>
          <div><div className="mb-2 text-sm font-semibold text-body">Harga</div><div className="flex flex-wrap gap-2">{chip("harga", "gratis", "Gratis")}{chip("harga", "bayar", "Berbayar")}</div></div>
        </div>
      </aside>
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><h1 className="text-2xl font-extrabold sm:text-3xl">Jelajahi acara</h1><p className="text-body">{total} acara ditemukan</p></div>
          <div className="flex flex-wrap gap-2 text-sm">
            {[["", "Terdekat"], ["murah", "Termurah"], ["mahal", "Termahal"], ["populer", "Terpopuler"], ["baru", "Terbaru"]].map(([v, l]) => (
              <Link key={v} href={url({ urut: v || undefined })} className={`rounded-full px-3 py-1.5 ${(f.urut ?? "") === v ? "bg-dark text-white" : "text-body hover:bg-slate-200"}`}>{l}</Link>
            ))}
          </div>
        </div>
        {items.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map((a) => <EventCard key={a.id} a={a} now={now} />)}</div>
        ) : (
          <Empty title="Belum ada acara yang cocok" href="/acara" cta="Hapus filter">Coba kurangi filter atau pilih &quot;Daring / hybrid&quot;. Acara daring terbuka untuk peserta dari seluruh Indonesia.</Empty>
        )}
        {halaman > 1 && (
          <nav aria-label="Halaman" className="mt-6 flex flex-wrap justify-center gap-2">
            {Array.from({ length: halaman }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={url({ hal: String(n) })} aria-current={n === hal ? "page" : undefined} className={`grid h-11 w-11 place-items-center rounded-btn border ${n === hal ? "border-primary bg-primary text-white" : "border-slate-300 bg-white"}`}>{n}</Link>
            ))}
          </nav>
        )}
      </section>
    </div>
  );
}
