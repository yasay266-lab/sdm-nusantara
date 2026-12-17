import type { Acara, JenisTiket, Pembicara } from "@prisma/client";
import { parseJson } from "@/lib/utils";

const OFF: Record<string, number> = { WIB: 7, WITA: 8, WIT: 9 };
const lokal = (d: Date, zona: string) => new Date(d.getTime() + (OFF[zona] ?? 7) * 3600e3).toISOString();

/** Ubah data acara dari database menjadi nilai awal formulir (tanggal/jam di zona acara). */
export function awalForm(a: Acara & { jenisTiket: JenisTiket[]; pembicara: Pembicara[] }) {
  const m = lokal(a.mulai, a.zonaWaktu), s = lokal(a.selesai, a.zonaWaktu);
  return {
    judul: a.judul, jenis: a.jenis, kategoriId: a.kategoriId, format: a.format, deskripsi: a.deskripsi,
    agenda: parseJson<string[]>(a.agenda, []).join("\n"),
    pembicara: a.pembicara.sort((x, y) => x.urutan - y.urutan).map((p) => (p.jabatan ? `${p.nama} - ${p.jabatan}` : p.nama)).join("\n"),
    tanggal: m.slice(0, 10), tanggalSelesai: s.slice(0, 10) !== m.slice(0, 10) ? s.slice(0, 10) : "", jamMulai: m.slice(11, 16), jamSelesai: s.slice(11, 16),
    zonaWaktu: a.zonaWaktu, provinsiId: a.provinsiId, kota: a.kota, alamat: a.alamat, linkDaring: a.linkDaring, tingkat: a.tingkat,
    jamPelajaran: a.jamPelajaran, adaSertifikat: a.adaSertifikat,
    tiket: a.jenisTiket.map((t) => ({ nama: t.nama, harga: t.harga, kuota: t.kuota, terjual: t.terjual })),
  };
}
