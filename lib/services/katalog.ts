import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { sekarang } from "@/lib/services/jam";

export const includeKartu = {
  kategori: true,
  provinsi: true,
  penyelenggara: { select: { nama: true, slug: true, statusVerifikasi: true } },
  jenisTiket: { select: { harga: true, kuota: true, terjual: true } },
} satisfies Prisma.AcaraInclude;
export type AcaraKartu = Prisma.AcaraGetPayload<{ include: typeof includeKartu }>;

export type Filter = { q?: string; provinsi?: string; kategori?: string; jenis?: string; format?: string; harga?: string; tingkat?: string; urut?: string; lalu?: string; hal?: string };

export const PER_HALAMAN = 12;

/** Acara yang tampil di katalog publik. */
export async function cariAcara(f: Filter) {
  const now = await sekarang();
  const where: Prisma.AcaraWhereInput = {
    tersembunyi: false,
    status: f.lalu ? { in: ["TERBIT", "SELESAI"] } : "TERBIT",
    ...(f.lalu ? {} : { selesai: { gte: now } }),
    ...(f.q ? { OR: [{ judul: { contains: f.q, mode: "insensitive" as const } }, { deskripsi: { contains: f.q, mode: "insensitive" as const } }, { kota: { contains: f.q, mode: "insensitive" as const } }, { penyelenggara: { nama: { contains: f.q, mode: "insensitive" as const } } }, { pembicara: { some: { nama: { contains: f.q, mode: "insensitive" as const } } } }] } : {}),
    ...(f.provinsi === "daring" ? { format: { in: ["DARING", "HYBRID"] } } : f.provinsi ? { provinsi: { slug: f.provinsi } } : {}),
    ...(f.kategori ? { kategori: { slug: f.kategori } } : {}),
    ...(f.jenis ? { jenis: f.jenis } : {}),
    ...(f.format ? { format: f.format } : {}),
    ...(f.tingkat ? { tingkat: f.tingkat } : {}),
    ...(f.harga === "gratis" ? { jenisTiket: { some: { harga: 0 } } } : f.harga === "bayar" ? { jenisTiket: { every: { harga: { gt: 0 } } } } : {}),
  };
  const semua = await db.acara.findMany({ where, include: includeKartu });
  const minH = (a: AcaraKartu) => Math.min(...a.jenisTiket.map((t) => t.harga));
  const terisi = (a: AcaraKartu) => a.jenisTiket.reduce((s, t) => s + t.terjual, 0);
  semua.sort((a, b) =>
    f.urut === "murah" ? minH(a) - minH(b) : f.urut === "mahal" ? minH(b) - minH(a) : f.urut === "populer" ? terisi(b) - terisi(a) : f.urut === "baru" ? +b.createdAt - +a.createdAt : +a.mulai - +b.mulai,
  );
  const hal = Math.max(1, Number(f.hal) || 1);
  return { total: semua.length, hal, halaman: Math.max(1, Math.ceil(semua.length / PER_HALAMAN)), items: semua.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN), now };
}
