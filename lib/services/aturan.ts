/**
 * Aturan bisnis murni (tanpa database) agar mudah diuji dengan Vitest.
 */
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { FEE_PERSEN, type StatusPendaftaran } from "@/lib/constants";

// ---------- Mesin status pendaftaran ----------
const TRANSISI: Record<StatusPendaftaran, StatusPendaftaran[]> = {
  MENUNGGU_BAYAR: ["LUNAS", "KEDALUWARSA", "DIBATALKAN"],
  LUNAS: ["REFUND", "DIBATALKAN"],
  KEDALUWARSA: [],
  DIBATALKAN: [],
  REFUND: [],
};

export class TransisiTidakSah extends Error {
  constructor(public dari: string, public ke: string) {
    super(`Status tidak bisa berubah dari ${dari} ke ${ke}`);
  }
}

/** Satu-satunya pintu perubahan status pendaftaran. Menolak transisi yang tidak sah. */
export function transisi(dari: string, ke: StatusPendaftaran): StatusPendaftaran {
  const boleh = TRANSISI[dari as StatusPendaftaran];
  if (!boleh || !boleh.includes(ke)) throw new TransisiTidakSah(dari, ke);
  return ke;
}
export const bolehTransisi = (dari: string, ke: StatusPendaftaran) => !!TRANSISI[dari as StatusPendaftaran]?.includes(ke);

// ---------- Harga & promo ----------
export type Promo = { tipe: string; nilai: number; kuota: number; terpakai: number; berlakuHingga: Date };

export function cekPromo(p: Promo | null, now: Date): string | null {
  if (!p) return "Kode promo tidak ditemukan.";
  if (p.berlakuHingga < now) return "Kode promo sudah kedaluwarsa.";
  if (p.terpakai >= p.kuota) return "Kuota kode promo sudah habis.";
  return null;
}

export function hitungHarga(harga: number, jumlah: number, promo: Pick<Promo, "tipe" | "nilai"> | null) {
  if (!Number.isInteger(jumlah) || jumlah < 1) throw new Error("Jumlah tidak sah");
  const subtotal = harga * jumlah;
  let diskon = 0;
  if (promo && subtotal > 0) {
    diskon = promo.tipe === "PERSEN" ? Math.round((subtotal * Math.min(100, promo.nilai)) / 100) : promo.nilai;
    diskon = Math.min(diskon, subtotal);
  }
  return { subtotal, diskon, total: subtotal - diskon };
}

// ---------- Refund ----------
/** Persentase refund saat peserta membatalkan: 100% s.d. H-7, 50% s.d. H-3, selain itu 0%. */
export function persenRefund(mulaiAcara: Date, now: Date) {
  const hari = (mulaiAcara.getTime() - now.getTime()) / 864e5;
  if (hari >= 7) return 100;
  if (hari >= 3) return 50;
  return 0;
}
export const nilaiRefund = (total: number, persen: number) => Math.round((total * persen) / 100);

// ---------- Fee & pencairan ----------
export function hitungPencairan(bruto: number) {
  const fee = Math.round((bruto * FEE_PERSEN) / 100);
  return { bruto, fee, bersih: bruto - fee };
}

// ---------- Kuota ----------
export const sisaKuota = (t: { kuota: number; terjual: number }) => Math.max(0, t.kuota - t.terjual);

// ---------- QR tiket ----------
const rahasiaQr = () => process.env.QR_SECRET || process.env.AUTH_SECRET || "dev-qr-secret";
const sig = (kode: string, secret: string) => createHmac("sha256", secret).update(kode).digest("base64url").slice(0, 16);

/** Isi QR: SDMN.<kode>.<tanda tangan>. QR palsu tidak lolos verifikasi. */
export const isiQr = (kodeTiket: string, secret = rahasiaQr()) => `SDMN.${kodeTiket}.${sig(kodeTiket, secret)}`;

/** Terima isi QR lengkap, atau kode tiket yang diketik manual. Mengembalikan kode tiket bila sah. */
export function bacaQr(input: string, secret = rahasiaQr()): { kode: string; manual: boolean } | null {
  const s = input.trim().toUpperCase().startsWith("SDMN.") ? input.trim() : input.trim().toUpperCase();
  const m = /^SDMN\.(TKT-[A-Z0-9]{6,})\.([A-Za-z0-9_-]{16})$/.exec(s);
  if (m) {
    const a = Buffer.from(sig(m[1]!, secret));
    const b = Buffer.from(m[2]!);
    return a.length === b.length && timingSafeEqual(a, b) ? { kode: m[1]!, manual: false } : null;
  }
  if (/^TKT-[A-Z0-9]{6,}$/.test(s)) return { kode: s, manual: true };
  return null;
}

// ---------- Sertifikat ----------
export const nomorSertifikat = (tahun: number, urut: number) => `CERT/SDM/${tahun}/${String(urut).padStart(5, "0")}`;

/** Hash isi sertifikat. Bila data diubah di database, hash tidak cocok lagi. */
export function hashSertifikat(c: { nomor: string; nama: string; judulAcara: string; tanggalAcara: Date }) {
  return createHash("sha256").update([c.nomor, c.nama, c.judulAcara, c.tanggalAcara.toISOString()].join("|")).digest("hex");
}

// ---------- Rating ----------
export function rataRating(nilai: number[]) {
  if (!nilai.length) return null;
  return Math.round((nilai.reduce((a, b) => a + b, 0) / nilai.length) * 10) / 10;
}

// ---------- Jam tenang ----------
/** True bila jam (0-23) berada di rentang jam tenang, termasuk rentang yang melewati tengah malam. */
export function dalamJamTenang(jamSekarang: number, mulai: number | null, selesai: number | null) {
  if (mulai == null || selesai == null || mulai === selesai) return false;
  return mulai < selesai ? jamSekarang >= mulai && jamSekarang < selesai : jamSekarang >= mulai || jamSekarang < selesai;
}
