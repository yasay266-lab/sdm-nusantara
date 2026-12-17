export const ROLES = ["PESERTA", "PENYELENGGARA", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const JENIS_ACARA = ["PELATIHAN", "SEMINAR", "WORKSHOP", "WEBINAR", "SERTIFIKASI"] as const;
export const FORMAT_ACARA = ["LURING", "DARING", "HYBRID"] as const;
export const TINGKAT = ["DASAR", "MENENGAH", "LANJUT"] as const;
export const ZONA = ["WIB", "WITA", "WIT"] as const;
export const JENIS_PENYELENGGARA = [
  "LEMBAGA_PELATIHAN",
  "KORPORAT",
  "ASOSIASI",
  "INSTANSI_PEMERINTAH",
  "KAMPUS",
  "KOMUNITAS",
] as const;
export const METODE_BAYAR = ["VA_BCA", "VA_MANDIRI", "VA_BRI", "QRIS", "GOPAY", "OVO"] as const;
export type MetodeBayar = (typeof METODE_BAYAR)[number] | "GRATIS";

export const STATUS_PENDAFTARAN = ["MENUNGGU_BAYAR", "LUNAS", "KEDALUWARSA", "DIBATALKAN", "REFUND"] as const;
export type StatusPendaftaran = (typeof STATUS_PENDAFTARAN)[number];

export const STATUS_ACARA = ["DRAF", "MENUNGGU_REVIEW", "TERBIT", "DITOLAK", "DIBATALKAN", "SELESAI"] as const;
export type StatusAcara = (typeof STATUS_ACARA)[number];

export const TINGKAT_NOTIF = ["KRITIS", "TINDAKAN", "PELUANG", "INFO"] as const;
export type TingkatNotif = (typeof TINGKAT_NOTIF)[number];

/** Fee platform untuk acara berbayar (5%). Acara gratis tanpa fee. */
export const FEE_PERSEN = 5;
/** Batas waktu pembayaran setelah checkout. */
export const BATAS_BAYAR_JAM = 24;
/** Jendela komplain setelah acara selesai sebelum dana cair. */
export const JENDELA_KOMPLAIN_JAM = 72;
/** Jumlah laporan yang menyembunyikan acara sementara. */
export const AMBANG_LAPORAN = 3;

export const LABEL: Record<string, string> = {
  PELATIHAN: "Pelatihan", SEMINAR: "Seminar", WORKSHOP: "Workshop", WEBINAR: "Webinar", SERTIFIKASI: "Sertifikasi",
  LURING: "Luring", DARING: "Daring", HYBRID: "Hybrid",
  DASAR: "Dasar", MENENGAH: "Menengah", LANJUT: "Lanjut",
  MENUNGGU_BAYAR: "Menunggu pembayaran", LUNAS: "Lunas", KEDALUWARSA: "Kedaluwarsa", DIBATALKAN: "Dibatalkan", REFUND: "Refund",
  DRAF: "Draf", MENUNGGU_REVIEW: "Menunggu review", TERBIT: "Terbit", DITOLAK: "Ditolak", SELESAI: "Selesai",
  MENUNGGU: "Menunggu", TERVERIFIKASI: "Terverifikasi",
  LEMBAGA_PELATIHAN: "Lembaga pelatihan", KORPORAT: "Korporat", ASOSIASI: "Asosiasi", INSTANSI_PEMERINTAH: "Instansi pemerintah", KAMPUS: "Kampus", KOMUNITAS: "Komunitas",
  TRANSFER: "Transfer bank", VA_BCA: "VA BCA", VA_MANDIRI: "VA Mandiri", VA_BRI: "VA BRI", QRIS: "QRIS", GOPAY: "GoPay", OVO: "OVO", GRATIS: "Gratis",
  PESERTA: "Peserta", PENYELENGGARA: "Penyelenggara", ADMIN: "Admin",
};
export const label = (k: string | null | undefined) => (k ? LABEL[k] ?? k : "");

/**
 * Mode pembayaran:
 * - "manual": peserta transfer ke rekening penyelenggara lalu penyelenggara
 *   mengonfirmasi. Siap dipakai tanpa payment gateway.
 * - "simulasi": tombol "Simulasikan pembayaran" untuk demo/uji coba.
 * Integrasi Midtrans/Xendit dapat ditambahkan sebagai mode ketiga.
 */
export const MODE_BAYAR = (process.env.PAYMENT_MODE === "simulasi" ? "simulasi" : "manual") as "manual" | "simulasi";
export const MODE_DEMO = process.env.NEXT_PUBLIC_DEMO === "true";
