import { z } from "zod";
import { FORMAT_ACARA, JENIS_ACARA, JENIS_PENYELENGGARA, METODE_BAYAR, TINGKAT, ZONA } from "@/lib/constants";

const wa = z.string().trim().regex(/^(\+62|62|0)8[0-9]{7,12}$/, "Nomor WhatsApp tidak valid, contoh 081234567890");

export const daftarAkunSchema = z
  .object({
    nama: z.string().trim().min(3, "Nama minimal 3 huruf").max(80),
    email: z.string().trim().toLowerCase().email("Email tidak valid"),
    telepon: wa,
    password: z.string().min(8, "Password minimal 8 karakter").max(72),
    peran: z.enum(["PESERTA", "PENYELENGGARA"]),
    namaLembaga: z.string().trim().max(100).optional(),
    jenisLembaga: z.enum(JENIS_PENYELENGGARA).optional(),
    kotaLembaga: z.string().trim().max(60).optional(),
    nib: z.string().trim().max(20).optional(),
  })
  .refine((d) => d.peran === "PESERTA" || (d.namaLembaga && d.namaLembaga.length >= 3), { message: "Nama lembaga wajib diisi", path: ["namaLembaga"] })
  .refine((d) => d.peran === "PESERTA" || !!d.jenisLembaga, { message: "Pilih jenis lembaga", path: ["jenisLembaga"] });

export const daftarAcaraSchema = z.object({
  acaraId: z.string().min(1),
  jenisTiketId: z.string().min(1, "Pilih jenis tiket"),
  jumlah: z.coerce.number().int().min(1).max(10),
  kodePromo: z.string().trim().toUpperCase().max(30).optional().transform((v) => v || undefined),
  namaSertifikat: z.string().trim().min(3, "Nama minimal 3 huruf").max(80),
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  whatsapp: wa,
  instansi: z.string().trim().min(2, "Instansi wajib diisi").max(100),
  jabatan: z.string().trim().max(80).optional(),
});

export const metodeSchema = z.enum(METODE_BAYAR);

export const acaraSchema = z
  .object({
    judul: z.string().trim().min(10, "Judul minimal 10 karakter").max(140),
    jenis: z.enum(JENIS_ACARA),
    kategoriId: z.coerce.number().int().positive(),
    format: z.enum(FORMAT_ACARA),
    deskripsi: z.string().trim().min(40, "Deskripsi minimal 40 karakter").max(4000),
    agenda: z.string().max(3000).default(""),
    pembicara: z.string().max(2000).default(""),
    tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi"),
    tanggalSelesai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
    jamMulai: z.string().regex(/^\d{2}:\d{2}$/, "Jam mulai wajib diisi"),
    jamSelesai: z.string().regex(/^\d{2}:\d{2}$/, "Jam selesai wajib diisi"),
    zonaWaktu: z.enum(ZONA),
    provinsiId: z.coerce.number().int().optional().or(z.literal("").transform(() => undefined)),
    kota: z.string().trim().max(80).optional(),
    alamat: z.string().trim().max(200).optional(),
    linkDaring: z.string().trim().url("Tautan daring harus diawali https://").optional().or(z.literal("")),
    tingkat: z.enum(TINGKAT),
    jamPelajaran: z.coerce.number().int().min(0).max(200),
    adaSertifikat: z.coerce.boolean().default(false),
    tiketNama: z.array(z.string().trim().min(1).max(40)).min(1, "Minimal satu jenis tiket"),
    tiketHarga: z.array(z.coerce.number().int().min(0).max(100_000_000)),
    tiketKuota: z.array(z.coerce.number().int().min(1).max(100_000)),
  })
  .refine((d) => d.format === "DARING" || (d.provinsiId && d.kota && d.alamat), { message: "Acara luring/hybrid wajib mengisi provinsi, kota, dan alamat", path: ["alamat"] })
  .refine((d) => d.format === "LURING" || !!d.linkDaring, { message: "Acara daring/hybrid wajib mengisi tautan daring", path: ["linkDaring"] })
  .refine((d) => d.tiketNama.length === d.tiketHarga.length && d.tiketNama.length === d.tiketKuota.length, { message: "Data tiket tidak lengkap", path: ["tiketNama"] });

export const promoSchema = z.object({
  kode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,20}$/, "Kode 4–20 huruf/angka"),
  tipe: z.enum(["PERSEN", "NOMINAL"]),
  nilai: z.coerce.number().int().positive(),
  kuota: z.coerce.number().int().positive().max(100000),
  berlakuHingga: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).refine((d) => d.tipe === "NOMINAL" || d.nilai <= 100, { message: "Diskon persen maksimal 100", path: ["nilai"] });

export const ulasanSchema = z.object({ rating: z.coerce.number().int().min(1).max(5), komentar: z.string().trim().min(5, "Tulis minimal 5 karakter").max(1000) });
export const laporanSchema = z.object({ alasan: z.string().trim().min(10, "Jelaskan minimal 10 karakter").max(500) });
export const kontakSchema = z.object({ nama: z.string().trim().min(3).max(80), email: z.string().trim().email(), lembaga: z.string().trim().min(2).max(100), pesan: z.string().trim().min(10).max(1000) });

/** Ambil pesan galat pertama dari Zod untuk ditampilkan. */
export const galatPertama = (e: z.ZodError) => e.issues[0]?.message ?? "Input tidak valid";
