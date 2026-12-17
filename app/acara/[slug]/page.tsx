import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { sekarang } from "@/lib/services/jam";
import { label } from "@/lib/constants";
import { inisial, rentangJam, rupiah, tanggal, waktuLengkap, relatif } from "@/lib/format";
import { parseJson } from "@/lib/utils";
import { rataRating, sisaKuota } from "@/lib/services/aturan";
import { Flash, Pill } from "@/components/ui";
import { gabungDaftarTunggu, kirimUlasan, laporkan, toggleFavorit } from "@/app/actions/publik";
import { SalinTombol } from "@/components/salin";

export const dynamic = "force-dynamic";

async function ambil(slug: string) {
  return db.acara.findUnique({
    where: { slug },
    include: { kategori: true, provinsi: true, penyelenggara: true, pembicara: { orderBy: { urutan: "asc" } }, jenisTiket: { orderBy: { harga: "asc" } }, ulasan: { include: { peserta: { select: { nama: true } } }, orderBy: { createdAt: "desc" } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await ambil((await params).slug);
  if (!a) return {};
  const desc = `${label(a.jenis)} ${a.kategori.nama} · ${tanggal(a.mulai, a.zonaWaktu)} · ${a.format === "DARING" ? "Daring" : a.kota}. ${a.deskripsi.slice(0, 120)}`;
  return { title: a.judul, description: desc, openGraph: { title: a.judul, description: desc, type: "article" } };
}

export default async function Detail({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ pesan?: string; galat?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const a = await ambil(slug);
  const s = await auth();
  const pemilik = s?.user?.role === "ADMIN" || (a && s?.user?.id === a.penyelenggara.ownerId);
  if (!a || ((!["TERBIT", "SELESAI"].includes(a.status) || a.tersembunyi) && !pemilik)) notFound();
  const now = await sekarang();
  const uid = s?.user?.id;
  const [fav, daftarSaya, hadir] = uid
    ? await Promise.all([
        db.favorit.findUnique({ where: { pesertaId_acaraId: { pesertaId: uid, acaraId: a.id } } }),
        db.pendaftaran.findMany({ where: { acaraId: a.id, pesertaId: uid, status: { in: ["LUNAS", "MENUNGGU_BAYAR"] } } }),
        db.tiket.findFirst({ where: { checkInPada: { not: null }, pendaftaran: { acaraId: a.id, pesertaId: uid, status: "LUNAS" } } }),
      ])
    : [null, [], null];
  const dibuka = a.status === "TERBIT" && a.mulai > now && !a.tersembunyi;
  const totalSisa = a.jenisTiket.reduce((n, t) => n + sisaKuota(t), 0);
  const rating = rataRating(a.ulasan.map((u) => u.rating));
  const agenda = parseJson<string[]>(a.agenda, []);
  const lokasi = a.format === "DARING" ? "Daring (tautan dikirim setelah pendaftaran lunas)" : `${a.alamat}, ${a.kota}, ${a.provinsi?.nama}`;
  const teksBagi = `${a.judul}\n${tanggal(a.mulai, a.zonaWaktu)}, ${rentangJam(a.mulai, a.selesai, a.zonaWaktu)}\n${a.format === "DARING" ? "Daring" : `${a.kota}, ${a.provinsi?.nama}`}\nPenyelenggara: ${a.penyelenggara.nama}`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Event", name: a.judul, startDate: a.mulai.toISOString(), endDate: a.selesai.toISOString(), description: a.deskripsi,
    eventAttendanceMode: `https://schema.org/${a.format === "DARING" ? "Online" : a.format === "HYBRID" ? "Mixed" : "Offline"}EventAttendanceMode`,
    eventStatus: a.status === "DIBATALKAN" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    location: a.format === "DARING" ? { "@type": "VirtualLocation", url: "https://sdmnusantara.id" } : { "@type": "Place", name: a.alamat, address: `${a.kota}, ${a.provinsi?.nama}, Indonesia` },
    organizer: { "@type": "Organization", name: a.penyelenggara.nama },
    offers: a.jenisTiket.map((t) => ({ "@type": "Offer", name: t.nama, price: t.harga, priceCurrency: "IDR", availability: sisaKuota(t) > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut" })),
  };

  return (
    <div className="wrap py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Flash pesan={sp.pesan} galat={sp.galat} />
      {a.status !== "TERBIT" && a.status !== "SELESAI" && <Flash galat={`Pratinjau: acara ini berstatus ${label(a.status)} dan belum tampil di katalog.`} />}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-6">
          <div className="flex min-h-56 flex-col justify-end gap-3 rounded-[20px] p-6 text-white sm:p-8" style={{ background: `linear-gradient(135deg, ${a.kategori.warna}, #0f172a)` }}>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full bg-accent px-3 py-1">{label(a.jenis)}</span>
              <span className="rounded-full bg-white/15 px-3 py-1">{label(a.format)}</span>
              <Link href={`/acara?kategori=${a.kategori.slug}`} className="rounded-full bg-white/15 px-3 py-1 hover:bg-white/25">{a.kategori.nama}</Link>
            </div>
            <h1 className="text-3xl font-extrabold text-white sm:text-4xl">{a.judul}</h1>
            <Link href={`/penyelenggara/${a.penyelenggara.slug}`} className="w-fit hover:underline">{a.penyelenggara.nama}{a.penyelenggara.statusVerifikasi === "TERVERIFIKASI" && " · ✓ Terverifikasi"}</Link>
          </div>
          <section className="card grid gap-3 p-6">
            <h2 className="text-xl font-bold">Tentang acara</h2>
            <p className="whitespace-pre-line">{a.deskripsi}</p>
            <div className="flex flex-wrap gap-2">
              <Pill>Tingkat {label(a.tingkat)}</Pill>
              {a.jamPelajaran > 0 && <Pill>{a.jamPelajaran} jam pelajaran</Pill>}
              {a.adaSertifikat && <Pill tone="g">E-sertifikat</Pill>}
              {rating && <Pill tone="o">★ {rating} dari {a.ulasan.length} ulasan</Pill>}
            </div>
          </section>
          {agenda.length > 0 && (
            <section className="card p-6"><h2 className="mb-3 text-xl font-bold">Agenda</h2><ol className="grid list-decimal gap-1 pl-5">{agenda.map((x, i) => <li key={i}>{x}</li>)}</ol></section>
          )}
          {a.pembicara.length > 0 && (
            <section className="card grid gap-4 p-6"><h2 className="text-xl font-bold">Pembicara</h2>
              {a.pembicara.map((p) => (
                <div key={p.id} className="flex items-center gap-3"><span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-primary-soft font-heading font-extrabold text-primary">{inisial(p.nama)}</span><span><b>{p.nama}</b><br /><span className="text-sm text-body">{p.jabatan}</span></span></div>
              ))}
            </section>
          )}
          {a.format !== "DARING" && a.lat && a.lng && (
            <section className="card overflow-hidden">
              <iframe title={`Peta lokasi ${a.alamat}`} className="h-64 w-full border-0" loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${a.lng - 0.01},${a.lat - 0.006},${a.lng + 0.01},${a.lat + 0.006}&layer=mapnik&marker=${a.lat},${a.lng}`} />
              <div className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"><span>{lokasi}</span><a className="font-semibold text-primary" href={`https://www.openstreetmap.org/?mlat=${a.lat}&mlon=${a.lng}#map=17/${a.lat}/${a.lng}`} target="_blank" rel="noreferrer">Buka peta besar</a></div>
            </section>
          )}
          <section className="card grid gap-2 p-6">
            <h2 className="text-xl font-bold">Kebijakan pembatalan</h2>
            <p className="text-body">Refund 100% bila dibatalkan paling lambat 7 hari sebelum acara, 50% sampai 3 hari sebelum acara, setelah itu tidak ada refund. Bila acara dibatalkan penyelenggara, dana dikembalikan penuh.</p>
          </section>
          <section id="ulasan" className="card grid gap-4 p-6">
            <h2 className="text-xl font-bold">Ulasan peserta {rating ? `· ★ ${rating}` : ""}</h2>
            {hadir && (
              <form action={kirimUlasan.bind(null, a.id, a.slug)} className="grid gap-3 rounded-btn bg-slate-50 p-4">
                <label className="field"><span>Nilai Anda</span><select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</select></label>
                <label className="field"><span>Ulasan</span><textarea name="komentar" required minLength={5} placeholder="Apa yang paling bermanfaat?" /></label>
                <button className="btn-primary w-fit">Kirim ulasan</button>
              </form>
            )}
            {a.ulasan.length === 0 ? <p className="text-body">Belum ada ulasan. Ulasan hanya bisa ditulis oleh peserta yang hadir.</p> : a.ulasan.map((u) => (
              <div key={u.id} className="border-t border-slate-100 pt-3"><div className="text-sm"><b>{u.peserta.nama}</b> · <span className="text-accent">{"★".repeat(u.rating)}</span> · <span className="text-body">{relatif(u.createdAt, now)}</span></div><p>{u.komentar}</p></div>
            ))}
          </section>
        </div>

        <aside className="card grid h-fit gap-4 p-5 lg:sticky lg:top-24">
          <div className="grid gap-1 text-sm">
            <b className="text-base">{tanggal(a.mulai, a.zonaWaktu)}</b>
            <span>{rentangJam(a.mulai, a.selesai, a.zonaWaktu)}{a.selesai.getTime() - a.mulai.getTime() > 864e5 ? ` · s.d. ${tanggal(a.selesai, a.zonaWaktu)}` : ""}</span>
            <span className="text-body">{lokasi}</span>
          </div>
          {daftarSaya.length > 0 && (
            <div className="rounded-btn bg-success-soft p-3 text-sm text-success">Anda sudah terdaftar ({daftarSaya.map((d) => d.kode).join(", ")}). <Link href="/akun/tiket" className="font-semibold underline">Lihat tiket</Link></div>
          )}
          <div className="grid gap-2">
            <h2 className="font-bold">Tiket</h2>
            {a.jenisTiket.map((t) => {
              const sisa = sisaKuota(t);
              const tutup = !!t.akhirJual && t.akhirJual < now;
              return (
                <div key={t.id} className="flex items-center justify-between gap-2 rounded-btn border border-slate-200 p-3">
                  <span><b>{t.nama}</b><span className="block text-xs text-body">{tutup ? "Penjualan berakhir" : sisa > 0 ? `Sisa ${sisa} dari ${t.kuota}` : "Habis"}{t.akhirJual && !tutup ? ` · s.d. ${waktuLengkap(t.akhirJual, a.zonaWaktu)}` : ""}</span></span>
                  <span className="text-right">
                    <span className="num block font-heading font-extrabold">{rupiah(t.harga)}</span>
                    {dibuka && !tutup && (sisa > 0
                      ? <Link href={`/acara/${a.slug}/daftar?tiket=${t.id}`} className="text-sm font-semibold text-primary">Pilih →</Link>
                      : uid ? <form action={gabungDaftarTunggu.bind(null, t.id, a.slug)}><button className="text-sm font-semibold text-accent">Daftar tunggu</button></form>
                      : <Link href={`/masuk?lanjut=/acara/${a.slug}`} className="text-sm font-semibold text-accent">Daftar tunggu</Link>)}
                  </span>
                </div>
              );
            })}
          </div>
          {dibuka ? (
            totalSisa > 0 ? <Link href={`/acara/${a.slug}/daftar`} className="btn-accent">Daftar Sekarang</Link> : <p className="rounded-btn bg-danger-soft p-3 text-sm text-danger">Kuota habis. Masuk daftar tunggu untuk dikabari bila ada kursi kosong.</p>
          ) : (
            <p className="rounded-btn bg-slate-100 p-3 text-sm text-body">{a.status === "DIBATALKAN" ? "Acara ini dibatalkan." : a.mulai <= now ? "Pendaftaran sudah ditutup." : "Pendaftaran belum dibuka."}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {uid ? <form action={toggleFavorit.bind(null, a.id, a.slug)}><button className="btn-outline w-full text-sm">{fav ? "♥ Tersimpan" : "♡ Simpan"}</button></form> : <Link href={`/masuk?lanjut=/acara/${a.slug}`} className="btn-outline text-sm">♡ Simpan</Link>}
            <a href={`/api/kalender/${a.slug}`} className="btn-outline text-sm">+ Kalender</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(teksBagi + "\n")}`} target="_blank" rel="noreferrer" className="btn-outline text-sm">Bagikan ke WA</a>
            <SalinTombol teks={teksBagi} />
          </div>
          {uid && (
            <details className="text-sm">
              <summary className="cursor-pointer text-body">Laporkan acara ini</summary>
              <form action={laporkan.bind(null, a.id, a.slug)} className="mt-2 grid gap-2">
                <textarea name="alasan" required minLength={10} placeholder="Apa yang tidak sesuai? Mis. informasi palsu, penipuan, konten tidak pantas." />
                <button className="btn-danger text-sm">Kirim laporan</button>
              </form>
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}
