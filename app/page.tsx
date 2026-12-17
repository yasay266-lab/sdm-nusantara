import Link from "next/link";
import { db } from "@/lib/db";
import { sekarang } from "@/lib/services/jam";
import { includeKartu } from "@/lib/services/katalog";
import { pemeliharaan } from "@/lib/services/operasional";
import { EventCard } from "@/components/event-card";
import { CountUp } from "@/components/count-up";
import { FormKontak } from "@/components/form-kontak";
import { Bars } from "@/components/ui";
import { rupiah, tanggalPendek } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Beranda() {
  await pemeliharaan();
  const now = await sekarang();
  const aktif = { status: "TERBIT", tersembunyi: false, selesai: { gte: now } } as const;
  const [terdekat, kategori, provinsi, nAcara, nPeserta, nPeny, nDaring, gratis] = await Promise.all([
    db.acara.findMany({ where: aktif, include: includeKartu, orderBy: { mulai: "asc" }, take: 6 }),
    db.kategori.findMany({ include: { _count: { select: { acara: { where: aktif } } } }, orderBy: { id: "asc" } }),
    db.acara.groupBy({ by: ["provinsiId"], where: { ...aktif, provinsiId: { not: null } }, _count: true }),
    db.acara.count({ where: aktif }),
    db.pendaftaran.count({ where: { status: "LUNAS" } }),
    db.penyelenggara.count({ where: { statusVerifikasi: "TERVERIFIKASI" } }),
    db.acara.count({ where: { ...aktif, format: { in: ["DARING", "HYBRID"] } } }),
    db.acara.findMany({ where: { ...aktif, jenisTiket: { some: { harga: 0 } } }, include: includeKartu, orderBy: { mulai: "asc" }, take: 3 }),
  ]);
  const prov = await db.provinsi.findMany({ where: { id: { in: provinsi.map((p) => p.provinsiId!) } } });
  const sebaran = provinsi
    .map((p) => { const pr = prov.find((x) => x.id === p.provinsiId)!; return { label: pr.nama, value: p._count, href: `/acara?provinsi=${pr.slug}` }; })
    .sort((a, b) => b.value - a.value);
  const hero = terdekat.slice(0, 3);

  return (
    <>
      <section className="relative overflow-hidden bg-dark text-white">
        <div className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.15fr_.85fr] lg:py-20">
          <div>
            <span className="inline-block rounded-full bg-orange-950 px-3 py-1 text-sm font-semibold text-orange-300">Platform Pelatihan SDM Nasional</span>
            <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl">
              Tingkatkan <span className="bg-gradient-to-r from-blue-400 to-accent bg-clip-text text-transparent">Kompetensi</span>, dari Sabang sampai Merauke
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-300">Temukan pelatihan, seminar, workshop, webinar, dan sertifikasi SDM dari penyelenggara terverifikasi. Daftar, bayar, dan dapatkan e-sertifikat di satu tempat.</p>
            <form action="/acara" className="mt-6 grid gap-2 rounded-card bg-white p-2 sm:grid-cols-[2fr_1fr_auto]">
              <input name="q" aria-label="Kata kunci" placeholder="Cari topik, mis. rekrutmen, K3, payroll" className="border-0 bg-slate-100" />
              <select name="kategori" aria-label="Kategori" className="border-0 bg-slate-100" defaultValue="">
                <option value="">Semua kategori</option>
                {kategori.map((k) => <option key={k.id} value={k.slug}>{k.nama}</option>)}
              </select>
              <button className="btn-accent">Cari Pelatihan</button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link href="/daftar?peran=penyelenggara" className="btn border border-slate-600 text-white hover:border-white">Publikasikan Acara Anda</Link>
              <a href="#cara" className="text-blue-300 hover:text-white">Lihat cara kerjanya</a>
            </div>
          </div>
          <div className="hidden gap-3 lg:grid">
            {hero.map((a, i) => (
              <Link key={a.id} href={`/acara/${a.slug}`} className="flex items-center gap-4 rounded-card border border-slate-700 bg-dark-2 p-4 transition hover:border-slate-500" style={{ marginLeft: [0, 40, 12][i] }}>
                <span className="grid h-14 w-14 flex-none place-items-center rounded-btn text-center font-heading text-xs font-extrabold leading-tight" style={{ background: a.kategori.warna }}>{tanggalPendek(a.mulai, a.zonaWaktu).replace(/ \d{4}$/, "")}</span>
                <span className="min-w-0"><b className="line-clamp-1">{a.judul}</b><span className="block text-sm text-slate-400">{a.format === "DARING" ? "Daring" : a.kota} · {rupiah(Math.min(...a.jenisTiket.map((t) => t.harga)))}</span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-primary text-white">
        <div className="wrap grid grid-cols-2 gap-4 py-6 sm:grid-cols-4">
          {[[nAcara, "acara mendatang"], [nPeserta, "pendaftaran lunas"], [nPeny, "penyelenggara terverifikasi"], [provinsi.length, `provinsi + ${nDaring} acara daring`]].map(([n, l]) => (
            <div key={String(l)}><CountUp n={Number(n)} className="num font-heading text-3xl font-extrabold text-orange-200 sm:text-4xl" /><div className="text-sm text-blue-100">{l}</div></div>
          ))}
        </div>
      </section>

      <section className="wrap py-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-2xl font-extrabold sm:text-3xl">Acara terdekat</h2><p className="text-body">Jadwal yang paling dekat dari hari ini.</p></div>
          <Link href="/acara" className="btn-outline">Lihat semua acara</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{terdekat.map((a) => <EventCard key={a.id} a={a} now={now} />)}</div>
        {terdekat.length === 0 && <p className="card p-8 text-center text-body">Belum ada acara terbit. Penyelenggara yang sudah terverifikasi bisa mulai mempublikasikan acara.</p>}
      </section>

      <section className="wrap pb-12">
        <h2 className="mb-5 text-2xl font-extrabold sm:text-3xl">Jelajahi per kategori</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {kategori.map((k) => (
            <Link key={k.id} href={`/acara?kategori=${k.slug}`} className="card grid gap-0.5 border-l-4 p-4 hover:border-primary" style={{ borderLeftColor: k.warna }}>
              <span className="font-semibold">{k.nama}</span><span className="text-sm text-body">{k._count.acara} acara</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap grid gap-10 pb-12 lg:grid-cols-2">
        <div>
          <h2 className="mb-1 text-2xl font-extrabold">Sebaran acara luring per provinsi</h2>
          <p className="mb-4 text-body">Klik provinsi untuk melihat acaranya. Acara daring terbuka untuk semua provinsi.</p>
          <Bars rows={[{ label: "Daring / hybrid", value: nDaring, href: "/acara?provinsi=daring" }, ...sebaran]} />
        </div>
        <div id="cara">
          <h2 className="mb-4 text-2xl font-extrabold">Cara kerjanya</h2>
          <ol className="grid gap-3 sm:grid-cols-2">
            {[["Cari", "Filter per kategori, provinsi, format, dan harga."], ["Daftar", "Isi data, pilih tiket, bayar lewat VA, QRIS, atau e-wallet."], ["Hadir", "Tunjukkan e-tiket QR saat check-in."], ["Sertifikat", "Unduh e-sertifikat yang bisa diverifikasi siapa pun."]].map(([j, d], i) => (
              <li key={j} className="card p-5"><span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-primary font-heading font-extrabold text-white">{i + 1}</span><h3 className="font-bold">{j}</h3><p className="text-sm text-body">{d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      {gratis.length > 0 && (
        <section className="bg-white py-12">
          <div className="wrap">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-extrabold">Acara gratis</h2><Link href="/acara?harga=gratis" className="btn-outline">Semua acara gratis</Link></div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{gratis.map((a) => <EventCard key={a.id} a={a} now={now} />)}</div>
          </div>
        </section>
      )}

      <section id="penyelenggara" className="wrap py-12">
        <div className="grid gap-8 rounded-[20px] bg-dark p-8 text-white lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">Untuk penyelenggara</h2>
            <ul className="mt-4 grid gap-2 text-slate-300">
              <li>✓ Publikasikan acara ke peserta dari seluruh Indonesia</li>
              <li>✓ Tiket, kuota, kode promo, dan daftar tunggu otomatis</li>
              <li>✓ Check-in dengan QR dan penghitung kehadiran langsung</li>
              <li>✓ Terbitkan e-sertifikat massal yang bisa diverifikasi publik</li>
              <li>✓ Dana aman: dicairkan setelah acara selesai</li>
            </ul>
            <Link href="/daftar?peran=penyelenggara" className="btn-accent mt-6">Daftar sebagai penyelenggara</Link>
          </div>
          <div id="harga" className="grid gap-3 sm:grid-cols-3">
            {[["Gratis", "Rp 0", "Acara gratis tanpa biaya. Acara berbayar dikenai fee 5% per tiket."], ["Pro", "Rp 499 rb/bln", "Fee 5%, kode promo tanpa batas, logo terverifikasi, laporan lengkap."], ["Enterprise", "Hubungi kami", "Untuk instansi dan korporasi: banyak tim, integrasi HRIS, invoice."]].map(([n, h, d]) => (
              <div key={n} className={`relative rounded-card border p-4 ${n === "Pro" ? "border-accent" : "border-slate-700"}`}>
                {n === "Pro" && <span className="absolute -top-3 left-4 rounded-full bg-accent px-2 py-0.5 text-xs font-bold">Paling Populer</span>}
                <div className="font-bold">{n}</div><div className="num my-1 font-heading text-xl font-extrabold text-orange-200">{h}</div><p className="text-sm text-slate-400">{d}</p>
              </div>
            ))}
            <p className="text-xs text-slate-500 sm:col-span-3">Harga paket adalah contoh dan bisa Anda ubah.</p>
          </div>
        </div>
      </section>

      <section id="kontak" className="wrap grid gap-8 pb-4 lg:grid-cols-2">
        <div><h2 className="text-2xl font-extrabold">Hubungi kami</h2><p className="mt-2 text-body">Ingin bermitra, mengadakan pelatihan untuk instansi Anda, atau butuh bantuan? Tinggalkan pesan dan tim kami akan menghubungi Anda.</p></div>
        <FormKontak />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-dark p-3 sm:hidden"><Link href="/acara" className="btn-accent w-full">Cari Pelatihan</Link></div>
    </>
  );
}
