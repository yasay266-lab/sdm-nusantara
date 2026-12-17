import { db } from "@/lib/db";
import { BATAS_BAYAR_JAM, MODE_BAYAR, type MetodeBayar } from "@/lib/constants";
import { cekPromo, hitungHarga, nilaiRefund, persenRefund, transisi } from "@/lib/services/aturan";
import { sekarang } from "@/lib/services/jam";
import { kirimLuar, kirimNotifikasi } from "@/lib/services/notifikasi";
import { audit } from "@/lib/services/audit";
import { acak } from "@/lib/utils";
import { rupiahPenuh, waktuLengkap } from "@/lib/format";

export class GagalDaftar extends Error {}

const PREFIX_VA: Record<string, string> = { VA_BCA: "3901", VA_MANDIRI: "8908", VA_BRI: "1288" };
export function nomorBayar(metode: MetodeBayar) {
  if (metode === "GRATIS") return "-";
  if (metode === "QRIS") return "QRIS-" + acak(12, "0123456789");
  if (metode in PREFIX_VA) return PREFIX_VA[metode] + acak(12, "0123456789");
  return "0812" + acak(8, "0123456789");
}

/**
 * Kunci kuota secara atomik: hanya berhasil bila sisa kuota cukup, sehingga dua
 * pendaftar bersamaan tidak bisa melebihi kuota (tanpa oversell).
 */
async function kunciKuota(tx: Pick<typeof db, "$executeRaw">, jenisTiketId: string, jumlah: number) {
  const n = await tx.$executeRaw`UPDATE "JenisTiket" SET "terjual" = "terjual" + ${jumlah} WHERE "id" = ${jenisTiketId} AND "terjual" + ${jumlah} <= "kuota"`;
  return n === 1;
}
async function lepasKuota(tx: Pick<typeof db, "$executeRaw">, jenisTiketId: string, jumlah: number) {
  await tx.$executeRaw`UPDATE "JenisTiket" SET "terjual" = CASE WHEN "terjual" < ${jumlah} THEN 0 ELSE "terjual" - ${jumlah} END WHERE "id" = ${jenisTiketId}`;
}

export type InputDaftar = {
  acaraId: string;
  jenisTiketId: string;
  jumlah: number;
  kodePromo?: string;
  namaSertifikat: string;
  email: string;
  whatsapp: string;
  instansi: string;
  jabatan?: string;
};

export async function buatPendaftaran(pesertaId: string, input: InputDaftar) {
  const now = await sekarang();
  const acara = await db.acara.findUnique({ where: { id: input.acaraId }, include: { jenisTiket: true } });
  if (!acara || acara.status !== "TERBIT" || acara.tersembunyi) throw new GagalDaftar("Acara tidak tersedia untuk pendaftaran.");
  if (acara.mulai <= now) throw new GagalDaftar("Pendaftaran sudah ditutup karena acara sudah dimulai.");
  const tiket = acara.jenisTiket.find((t) => t.id === input.jenisTiketId);
  if (!tiket) throw new GagalDaftar("Jenis tiket tidak ditemukan.");
  if (tiket.akhirJual && tiket.akhirJual < now) throw new GagalDaftar(`Penjualan tiket ${tiket.nama} sudah berakhir.`);

  let promo = null;
  if (input.kodePromo) {
    promo = await db.kodePromo.findUnique({ where: { acaraId_kode: { acaraId: acara.id, kode: input.kodePromo.toUpperCase() } } });
    const err = cekPromo(promo, now);
    if (err) throw new GagalDaftar(err);
  }
  const harga = hitungHarga(tiket.harga, input.jumlah, promo);
  const gratis = harga.total === 0;
  const kode = `SDM-${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${acak(5, "0123456789")}`;

  const p = await db.$transaction(async (tx) => {
    if (!(await kunciKuota(tx, tiket.id, input.jumlah))) throw new GagalDaftar(`Sisa kuota tiket ${tiket.nama} tidak cukup.`);
    if (promo) {
      const ok = await tx.kodePromo.updateMany({ where: { id: promo.id, terpakai: { lt: promo.kuota } }, data: { terpakai: { increment: 1 } } });
      if (ok.count !== 1) throw new GagalDaftar("Kuota kode promo sudah habis.");
    }
    return tx.pendaftaran.create({
      data: {
        kode, acaraId: acara.id, pesertaId, jenisTiketId: tiket.id, jumlah: input.jumlah,
        namaSertifikat: input.namaSertifikat, email: input.email, whatsapp: input.whatsapp, instansi: input.instansi, jabatan: input.jabatan || null,
        kodePromo: promo ? promo.kode : null, subtotal: harga.subtotal, diskon: harga.diskon, total: harga.total,
        status: "MENUNGGU_BAYAR",
        batasBayar: gratis ? null : new Date(now.getTime() + BATAS_BAYAR_JAM * 3600e3),
        pembayaran: { create: { metode: gratis ? "GRATIS" : MODE_BAYAR === "manual" ? "TRANSFER" : "VA_BCA", nomorBayar: gratis || MODE_BAYAR === "manual" ? "-" : nomorBayar("VA_BCA"), jumlah: harga.total } },
      },
    });
  });
  await audit(pesertaId, "DAFTAR", p.kode, { acara: acara.judul, total: p.total });
  if (gratis) await konfirmasiPembayaran(p.kode, "GRATIS");
  else
    await kirimNotifikasi({
      userId: pesertaId, tingkat: "TINDAKAN", judul: "Selesaikan pembayaran",
      konteks: `${acara.judul}: bayar ${rupiahPenuh(p.total)} sebelum ${waktuLengkap(p.batasBayar!)} agar kursi Anda tidak dilepas.`,
      aksiLabel: "Bayar sekarang", aksiUrl: `/bayar/${p.kode}`, kunci: `bayar-${p.kode}`,
    });
  return p;
}

/** Mode manual: peserta menyatakan sudah transfer. Kuota tetap dikunci sampai penyelenggara memeriksa. */
export async function klaimBayar(kode: string, pesertaId: string) {
  const now = await sekarang();
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { acara: { include: { penyelenggara: true } } } });
  if (!p || p.pesertaId !== pesertaId || p.status !== "MENUNGGU_BAYAR") throw new GagalDaftar("Tagihan tidak ditemukan.");
  if (p.batasBayar && p.batasBayar < now && !p.klaimBayarPada) throw new GagalDaftar("Batas waktu pembayaran sudah lewat.");
  await db.pendaftaran.update({ where: { id: p.id }, data: { klaimBayarPada: now } });
  await kirimNotifikasi({
    userId: p.acara.penyelenggara.ownerId, tingkat: "TINDAKAN", judul: "Konfirmasi pembayaran peserta",
    konteks: `${p.namaSertifikat} menyatakan sudah transfer ${rupiahPenuh(p.total)} untuk ${p.acara.judul}. Cek mutasi rekening lalu konfirmasi.`,
    aksiLabel: "Periksa", aksiUrl: "/penyelenggara-panel/pendaftar?status=KONFIRMASI", kunci: `klaim-${p.kode}`, luar: true,
  });
  await audit(pesertaId, "KLAIM_BAYAR", p.kode, {});
}

/** Mode manual: penyelenggara menolak klaim transfer (dana tidak ditemukan). */
export async function tolakKlaim(kode: string, penyelenggaraId: string, olehUserId: string) {
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { acara: true } });
  if (!p || p.acara.penyelenggaraId !== penyelenggaraId || p.status !== "MENUNGGU_BAYAR") throw new GagalDaftar("Tagihan tidak ditemukan.");
  await db.pendaftaran.update({ where: { id: p.id }, data: { klaimBayarPada: null } });
  await kirimNotifikasi({ userId: p.pesertaId, tingkat: "TINDAKAN", judul: "Transfer belum ditemukan", konteks: `Penyelenggara ${p.acara.judul} belum menemukan transfer Anda. Periksa nominal dan rekening tujuan, lalu konfirmasi ulang.`, aksiLabel: "Buka tagihan", aksiUrl: `/bayar/${p.kode}`, luar: true });
  await audit(olehUserId, "TOLAK_KLAIM", p.kode, {});
}

/** Mode manual: penyelenggara mengonfirmasi dana sudah masuk. */
export async function konfirmasiOlehPenyelenggara(kode: string, penyelenggaraId: string, olehUserId: string) {
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { acara: true } });
  if (!p || p.acara.penyelenggaraId !== penyelenggaraId) throw new GagalDaftar("Pendaftaran tidak ditemukan.");
  await konfirmasiPembayaran(kode, "KONFIRMASI_PENYELENGGARA");
  await audit(olehUserId, "KONFIRMASI_BAYAR", kode, {});
}

export async function gantiMetode(kode: string, pesertaId: string, metode: MetodeBayar) {
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { pembayaran: true } });
  if (!p || p.pesertaId !== pesertaId || p.status !== "MENUNGGU_BAYAR" || !p.pembayaran) throw new GagalDaftar("Tagihan tidak ditemukan.");
  await db.pembayaran.update({ where: { id: p.pembayaran.id }, data: { metode, nomorBayar: nomorBayar(metode) } });
}

/**
 * Dipanggil oleh webhook payment gateway (di sini: tombol/route simulasi).
 * Mengubah status menjadi LUNAS, membuat tiket QR, dan menahan dana di saldo
 * tertahan penyelenggara sampai acara selesai.
 */
export async function konfirmasiPembayaran(kode: string, sumber: string) {
  const now = await sekarang();
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { acara: true, pembayaran: true } });
  if (!p) throw new GagalDaftar("Pendaftaran tidak ditemukan.");
  if (p.status === "LUNAS") return p; // idempoten: webhook bisa terkirim dua kali
  if (p.status === "MENUNGGU_BAYAR" && !p.klaimBayarPada && p.batasBayar && p.batasBayar < now) {
    await kedaluwarsakan(p.id);
    throw new GagalDaftar("Batas waktu pembayaran sudah lewat.");
  }
  const ke = transisi(p.status, "LUNAS");
  await db.$transaction(async (tx) => {
    const ok = await tx.pendaftaran.updateMany({ where: { id: p.id, status: "MENUNGGU_BAYAR" }, data: { status: ke } });
    if (ok.count !== 1) throw new GagalDaftar("Status pendaftaran sudah berubah.");
    if (p.pembayaran) await tx.pembayaran.update({ where: { id: p.pembayaran.id }, data: { status: "BERHASIL", dibayarPada: now } });
    for (let i = 0; i < p.jumlah; i++) {
      await tx.tiket.create({
        data: { kode: "TKT-" + acak(6), pendaftaranId: p.id, namaPemegang: i === 0 ? p.namaSertifikat : `${p.namaSertifikat} (peserta ${i + 1})` },
      });
    }
    if (p.total > 0) await tx.penyelenggara.update({ where: { id: p.acara.penyelenggaraId }, data: { saldoTertahan: { increment: p.total } } });
  });
  await audit(p.pesertaId, "BAYAR", p.kode, { sumber, total: p.total });
  await db.notifikasi.updateMany({ where: { userId: p.pesertaId, kunci: `bayar-${p.kode}` }, data: { dibaca: true } });
  await kirimNotifikasi({
    userId: p.pesertaId, tingkat: "INFO", judul: p.total > 0 ? "Pembayaran diterima" : "Pendaftaran berhasil",
    konteks: `E-tiket ${p.acara.judul} sudah tersedia.`, aksiLabel: "Lihat tiket", aksiUrl: "/akun/tiket", kunci: `lunas-${p.kode}`,
  });
  await kirimLuar(p.email, p.whatsapp, `E-tiket ${p.acara.judul} (${p.kode}) sudah terbit. Buka menu Tiket Saya di SDM Nusantara.`);
  const peny = await db.penyelenggara.findUnique({ where: { id: p.acara.penyelenggaraId } });
  if (peny) {
    const t = await db.jenisTiket.findMany({ where: { acaraId: p.acaraId } });
    const kuota = t.reduce((s, x) => s + x.kuota, 0), terjual = t.reduce((s, x) => s + x.terjual, 0);
    if (kuota > 0 && terjual / kuota >= 0.8)
      await kirimNotifikasi({ userId: peny.ownerId, tingkat: "INFO", judul: "Kuota hampir penuh", konteks: `${p.acara.judul} sudah terisi ${Math.round((terjual / kuota) * 100)}%.`, aksiLabel: "Lihat pendaftar", aksiUrl: `/penyelenggara-panel/pendaftar?acara=${p.acaraId}`, kunci: `penuh80-${p.acaraId}` });
  }
  return p;
}

async function kedaluwarsakan(pendaftaranId: string) {
  const p = await db.pendaftaran.findUnique({ where: { id: pendaftaranId }, include: { acara: true } });
  if (!p || p.status !== "MENUNGGU_BAYAR") return;
  transisi(p.status, "KEDALUWARSA");
  await db.$transaction(async (tx) => {
    const ok = await tx.pendaftaran.updateMany({ where: { id: p.id, status: "MENUNGGU_BAYAR" }, data: { status: "KEDALUWARSA" } });
    if (ok.count !== 1) return;
    await tx.pembayaran.updateMany({ where: { pendaftaranId: p.id }, data: { status: "GAGAL" } });
    await lepasKuota(tx, p.jenisTiketId, p.jumlah);
  });
  await kirimNotifikasi({ userId: p.pesertaId, tingkat: "INFO", judul: "Tagihan kedaluwarsa", konteks: `Kursi ${p.acara.judul} sudah dilepas karena belum dibayar.`, aksiLabel: "Daftar lagi", aksiUrl: `/acara/${p.acara.slug}`, kunci: `exp-${p.kode}` });
  await tawarkanDaftarTunggu(p.jenisTiketId);
}

/** Peserta membatalkan pendaftaran. Refund mengikuti kebijakan H-7/H-3. */
export async function batalkanOlehPeserta(kode: string, pesertaId: string) {
  const now = await sekarang();
  const p = await db.pendaftaran.findUnique({ where: { kode }, include: { acara: true, tiket: true } });
  if (!p || p.pesertaId !== pesertaId) throw new GagalDaftar("Pendaftaran tidak ditemukan.");
  if (p.tiket.some((t) => t.checkInPada)) throw new GagalDaftar("Tiket yang sudah check-in tidak bisa dibatalkan.");
  if (p.acara.mulai <= now) throw new GagalDaftar("Acara sudah dimulai.");
  const lunas = p.status === "LUNAS";
  const persen = lunas ? persenRefund(p.acara.mulai, now) : 0;
  const refund = nilaiRefund(p.total, persen);
  const ke = transisi(p.status, lunas && refund > 0 ? "REFUND" : "DIBATALKAN");
  await db.$transaction(async (tx) => {
    const ok = await tx.pendaftaran.updateMany({ where: { id: p.id, status: p.status }, data: { status: ke, refund } });
    if (ok.count !== 1) throw new GagalDaftar("Status pendaftaran sudah berubah.");
    await lepasKuota(tx, p.jenisTiketId, p.jumlah);
    // Dana yang tidak direfund tetap menjadi hak penyelenggara (tetap tertahan sampai acara selesai).
    if (lunas && refund > 0) {
      await tx.penyelenggara.update({ where: { id: p.acara.penyelenggaraId }, data: { saldoTertahan: { decrement: refund } } });
      await tx.pembayaran.updateMany({ where: { pendaftaranId: p.id }, data: { status: "DIKEMBALIKAN" } });
    }
  });
  await audit(pesertaId, "BATAL", p.kode, { persen, refund });
  await kirimNotifikasi({ userId: pesertaId, tingkat: "INFO", judul: "Pendaftaran dibatalkan", konteks: refund > 0 ? `Refund ${rupiahPenuh(refund)} (${persen}%) diproses ke metode pembayaran Anda.` : `Pendaftaran ${p.acara.judul} sudah dibatalkan.`, kunci: `batal-${p.kode}` });
  await tawarkanDaftarTunggu(p.jenisTiketId);
  return { persen, refund };
}

export async function masukDaftarTunggu(jenisTiketId: string, userId: string) {
  await db.daftarTunggu.upsert({ where: { jenisTiketId_userId: { jenisTiketId, userId } }, create: { jenisTiketId, userId }, update: {} });
}

/** Saat ada kursi kosong, tawarkan ke antrean daftar tunggu paling awal. */
export async function tawarkanDaftarTunggu(jenisTiketId: string) {
  const t = await db.jenisTiket.findUnique({ where: { id: jenisTiketId }, include: { acara: true } });
  if (!t || t.terjual >= t.kuota) return;
  const now = await sekarang();
  const antre = await db.daftarTunggu.findFirst({ where: { jenisTiketId, status: "MENUNGGU" }, orderBy: { createdAt: "asc" } });
  if (!antre) return;
  await db.daftarTunggu.update({ where: { id: antre.id }, data: { status: "DITAWARI", ditawariPada: now } });
  await kirimNotifikasi({
    userId: antre.userId, tingkat: "PELUANG", judul: "Ada kursi kosong untuk Anda",
    konteks: `Tiket ${t.nama} ${t.acara.judul} tersedia lagi. Segera daftar sebelum diambil orang lain.`,
    aksiLabel: "Daftar sekarang", aksiUrl: `/acara/${t.acara.slug}`, kunci: `tunggu-${antre.id}`, luar: true,
  });
}

/** Penyelenggara membatalkan acara: semua peserta lunas mendapat refund 100%. */
export async function batalkanAcara(acaraId: string, olehUserId: string, alasan: string) {
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { pendaftaran: true } });
  if (!a) throw new GagalDaftar("Acara tidak ditemukan.");
  if (["DIBATALKAN", "SELESAI"].includes(a.status)) throw new GagalDaftar("Acara sudah tidak aktif.");
  let totalRefund = 0;
  for (const p of a.pendaftaran) {
    if (p.status === "LUNAS") {
      await db.pendaftaran.update({ where: { id: p.id }, data: { status: transisi(p.status, "REFUND"), refund: p.total } });
      await db.pembayaran.updateMany({ where: { pendaftaranId: p.id }, data: { status: "DIKEMBALIKAN" } });
      totalRefund += p.total;
    } else if (p.status === "MENUNGGU_BAYAR") {
      await db.pendaftaran.update({ where: { id: p.id }, data: { status: transisi(p.status, "DIBATALKAN") } });
    } else continue;
    await kirimNotifikasi({
      userId: p.pesertaId, tingkat: "KRITIS", judul: "Acara dibatalkan penyelenggara",
      konteks: `${a.judul} dibatalkan. ${p.total > 0 && p.status === "LUNAS" ? `Refund penuh ${rupiahPenuh(p.total)} diproses.` : ""} Alasan: ${alasan}`,
      aksiLabel: "Cari acara lain", aksiUrl: "/acara", kunci: `acarabatal-${a.id}-${p.id}`,
    });
  }
  await db.$transaction([
    db.acara.update({ where: { id: a.id }, data: { status: "DIBATALKAN" } }),
    db.penyelenggara.update({ where: { id: a.penyelenggaraId }, data: { saldoTertahan: { decrement: totalRefund } } }),
  ]);
  await audit(olehUserId, "BATALKAN_ACARA", a.id, { alasan, totalRefund });
}

export { kedaluwarsakan };
