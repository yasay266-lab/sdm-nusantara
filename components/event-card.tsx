import Link from "next/link";
import type { AcaraKartu } from "@/lib/services/katalog";
import { label } from "@/lib/constants";
import { rupiah, tanggalPendek, jam } from "@/lib/format";
import { Pill } from "@/components/ui";

export function EventCard({ a, now }: { a: AcaraKartu; now: Date }) {
  const kuota = a.jenisTiket.reduce((s, t) => s + t.kuota, 0);
  const terisi = a.jenisTiket.reduce((s, t) => s + t.terjual, 0);
  const sisa = Math.max(0, kuota - terisi);
  const min = Math.min(...a.jenisTiket.map((t) => t.harga));
  const lewat = a.selesai < now;
  return (
    <Link href={`/acara/${a.slug}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex h-32 flex-col justify-between p-4 text-white" style={{ background: `linear-gradient(135deg, ${a.kategori.warna}, #0f172a)` }}>
        <span className="text-xs font-semibold opacity-90">{label(a.jenis)} · {label(a.format)}</span>
        <span className="font-heading text-lg font-extrabold leading-tight">{a.kategori.nama}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-base font-bold group-hover:text-primary">{a.judul}</h3>
        <div className="grid gap-0.5 text-sm text-body">
          <span>{tanggalPendek(a.mulai, a.zonaWaktu)} · {jam(a.mulai, a.zonaWaktu)} {a.zonaWaktu}</span>
          <span>{a.format === "DARING" ? "Daring, terbuka se-Indonesia" : `${a.kota}, ${a.provinsi?.nama ?? ""}`}</span>
          <span className="truncate">{a.penyelenggara.nama}{a.penyelenggara.statusVerifikasi === "TERVERIFIKASI" && <span className="ml-1 font-semibold text-success">✓</span>}</span>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="num font-heading text-lg font-extrabold">{min === 0 ? "Gratis" : `mulai ${rupiah(min)}`}</span>
          {lewat ? <Pill tone="n">Selesai</Pill> : sisa === 0 ? <Pill tone="r">Kuota habis</Pill> : terisi / kuota >= 0.8 ? <Pill tone="o">Segera penuh</Pill> : <Pill tone="g">Sisa {sisa}</Pill>}
        </div>
      </div>
    </Link>
  );
}
