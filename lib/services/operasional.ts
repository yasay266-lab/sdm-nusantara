import { db } from "@/lib/db";
import { AMBANG_LAPORAN, JENDELA_KOMPLAIN_JAM } from "@/lib/constants";
import { bacaQr, hashSertifikat, hitungPencairan, nomorSertifikat } from "@/lib/services/aturan";
import { sekarang } from "@/lib/services/jam";
import { kirimNotifikasi, notifAdmin } from "@/lib/services/notifikasi";
import { audit } from "@/lib/services/audit";
import { kedaluwarsakan } from "@/lib/services/pendaftaran";
import { rupiahPenuh, waktuLengkap } from "@/lib/format";

export class GagalOperasi extends Error {}

// ---------- Check-in ----------
export type HasilCheckIn =
  | { ok: true; nama: string; instansi: string; acara: string; tiket: string; hadir: number; total: number }
  | { ok: false; alasan: string };

/** Validasi QR/kode tiket untuk acara tertentu milik penyelenggara, lalu catat kehadiran. */
export async function checkIn(input: string, acaraId: string, penyelenggaraId: string, petugasId: string): Promise<HasilCheckIn> {
  const now = await sekarang();
  const baca = bacaQr(input);
  if (!baca) return { ok: false, alasan: "QR atau kode tiket tidak sah. Kemungkinan tiket palsu atau salah ketik." };
  const t = await db.tiket.findUnique({ where: { kode: baca.kode }, include: { pendaftaran: { include: { acara: true, jenisTiket: true } } } });
  if (!t) return { ok: false, alasan: "Kode tiket tidak terdaftar." };
  const p = t.pendaftaran;
  if (p.acara.penyelenggaraId !== penyelenggaraId) return { ok: false, alasan: "Tiket ini bukan untuk acara Anda." };
  if (p.acaraId !== acaraId) return { ok: false, alasan: `Tiket ini untuk acara lain: ${p.acara.judul}.` };
  if (p.status !== "LUNAS") return { ok: false, alasan: `Status pendaftaran ${p.status.toLowerCase().replace("_", " ")}, belum bisa check-in.` };
  if (t.checkInPada) return { ok: false, alasan: `Tiket sudah dipakai check-in pada ${waktuLengkap(t.checkInPada, p.acara.zonaWaktu)}.` };
  const ok = await db.tiket.updateMany({ where: { id: t.id, checkInPada: null }, data: { checkInPada: now, checkInOlehId: petugasId } });
  if (ok.count !== 1) return { ok: false, alasan: "Tiket baru saja dipakai check-in." };
  await audit(petugasId, "CHECKIN", t.kode, { acara: p.acaraId, manual: baca.manual });
  const [hadir, total] = await Promise.all([
    db.tiket.count({ where: { checkInPada: { not: null }, pendaftaran: { acaraId, status: "LUNAS" } } }),
    db.tiket.count({ where: { pendaftaran: { acaraId, status: "LUNAS" } } }),
  ]);
  return { ok: true, nama: t.namaPemegang, instansi: p.instansi, acara: p.acara.judul, tiket: p.jenisTiket.nama, hadir, total };
}

// ---------- Sertifikat ----------
/** Terbitkan sertifikat untuk semua peserta yang memenuhi syarat dan belum punya sertifikat. */
export async function terbitkanSertifikat(acaraId: string, penyelenggaraId: string, olehUserId: string) {
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { penyelenggara: true } });
  if (!a || a.penyelenggaraId !== penyelenggaraId) throw new GagalOperasi("Acara tidak ditemukan.");
  if (!a.adaSertifikat) throw new GagalOperasi("Acara ini tidak menyediakan sertifikat.");
  const now = await sekarang();
  if (a.mulai > now) throw new GagalOperasi("Sertifikat baru bisa diterbitkan setelah acara dimulai.");
  const tiket = await db.tiket.findMany({
    where: {
      sertifikat: null,
      pendaftaran: { acaraId, status: "LUNAS" },
      ...(a.sertifikatSemuaLunas ? {} : { checkInPada: { not: null } }),
    },
    include: { pendaftaran: true },
  });
  let n = 0;
  for (const t of tiket) {
    await db.$transaction(async (tx) => {
      const tahun = a.mulai.getUTCFullYear();
      const urut = (await tx.sertifikat.count({ where: { nomor: { startsWith: `CERT/SDM/${tahun}/` } } })) + 1;
      const data = { nomor: nomorSertifikat(tahun, urut), nama: t.namaPemegang, judulAcara: a.judul, penyelenggara: a.penyelenggara.nama, tanggalAcara: a.mulai, jamPelajaran: a.jamPelajaran };
      await tx.sertifikat.create({ data: { ...data, tiketId: t.id, hash: hashSertifikat(data) } });
    });
    n++;
    await kirimNotifikasi({ userId: t.pendaftaran.pesertaId, tingkat: "INFO", judul: "Sertifikat terbit", konteks: `Sertifikat ${a.judul} atas nama ${t.namaPemegang} siap diunduh.`, aksiLabel: "Lihat sertifikat", aksiUrl: "/akun/sertifikat", kunci: `sert-${t.id}`, luar: true });
  }
  await audit(olehUserId, "TERBIT_SERTIFIKAT", acaraId, { jumlah: n });
  return n;
}

export async function verifikasiSertifikat(nomor: string) {
  const c = await db.sertifikat.findUnique({ where: { nomor: nomor.trim().toUpperCase() } });
  if (!c) return null;
  const utuh = c.hash === hashSertifikat(c);
  return { ...c, utuh };
}

// ---------- Moderasi ----------
export async function laporkanAcara(acaraId: string, userId: string, alasan: string) {
  await db.laporan.upsert({ where: { pelaporId_acaraId: { pelaporId: userId, acaraId } }, create: { pelaporId: userId, acaraId, alasan }, update: { alasan } });
  const n = await db.laporan.count({ where: { acaraId, status: "BARU" } });
  if (n >= AMBANG_LAPORAN) {
    const a = await db.acara.update({ where: { id: acaraId }, data: { tersembunyi: true } });
    await notifAdmin("Acara disembunyikan otomatis", `${a.judul} menerima ${n} laporan dan disembunyikan sampai ditinjau.`, "/admin/laporan", `sembunyi-${acaraId}-${n}`);
  }
}

// ---------- Pemeliharaan berkala ----------
let terakhir = 0;
/**
 * Pekerjaan otomatis: kedaluwarsakan tagihan, tandai acara selesai, kirim
 * pengingat, dan cairkan dana. Dipanggil saat halaman dimuat (maks. tiap 30
 * detik) dan dari panel simulasi; di produksi bisa dipanggil cron.
 */
export async function pemeliharaan(paksa = false) {
  if (!paksa && Date.now() - terakhir < 30_000) return;
  terakhir = Date.now();
  const now = await sekarang();

  // 1. Tagihan lewat batas bayar
  const lewat = await db.pendaftaran.findMany({ where: { status: "MENUNGGU_BAYAR", klaimBayarPada: null, batasBayar: { lt: now } }, select: { id: true } });
  for (const p of lewat) await kedaluwarsakan(p.id);

  // 2. Pengingat 1 jam sebelum batas bayar
  const segera = await db.pendaftaran.findMany({ where: { status: "MENUNGGU_BAYAR", klaimBayarPada: null, batasBayar: { gte: now, lt: new Date(now.getTime() + 3600e3) } }, include: { acara: true } });
  for (const p of segera)
    await kirimNotifikasi({ userId: p.pesertaId, tingkat: "TINDAKAN", judul: "Batas bayar kurang dari 1 jam", konteks: `${p.acara.judul}: bayar ${rupiahPenuh(p.total)} sekarang agar kursi tidak dilepas.`, aksiLabel: "Bayar", aksiUrl: `/bayar/${p.kode}`, kunci: `bayar1j-${p.kode}`, luar: true });

  // 3. Pengingat acara H-3, H-1, 1 jam
  const mendatang = await db.acara.findMany({ where: { status: "TERBIT", mulai: { gt: now, lt: new Date(now.getTime() + 3 * 864e5) } }, include: { pendaftaran: { where: { status: "LUNAS" } } } });
  for (const a of mendatang) {
    const sisaJam = (a.mulai.getTime() - now.getTime()) / 3600e3;
    const tahap = sisaJam <= 1 ? "1j" : sisaJam <= 24 ? "h1" : "h3";
    const teks = tahap === "1j" ? "dimulai kurang dari 1 jam lagi" : tahap === "h1" ? "berlangsung besok" : "berlangsung 3 hari lagi";
    for (const p of a.pendaftaran)
      await kirimNotifikasi({ userId: p.pesertaId, tingkat: "INFO", judul: `Pengingat: ${a.judul}`, konteks: `Acara ${teks}, ${waktuLengkap(a.mulai, a.zonaWaktu)}. Siapkan e-tiket QR Anda.`, aksiLabel: "Lihat tiket", aksiUrl: "/akun/tiket", kunci: `ingat-${tahap}-${p.id}`, luar: true });
  }

  // 4. Penyelenggara: H-7 pendaftar < 20%
  const h7 = await db.acara.findMany({ where: { status: "TERBIT", mulai: { gt: now, lt: new Date(now.getTime() + 7 * 864e5) } }, include: { jenisTiket: true, penyelenggara: true } });
  for (const a of h7) {
    const k = a.jenisTiket.reduce((s, t) => s + t.kuota, 0), j = a.jenisTiket.reduce((s, t) => s + t.terjual, 0);
    if (k && j / k < 0.2)
      await kirimNotifikasi({ userId: a.penyelenggara.ownerId, tingkat: "TINDAKAN", judul: "Pendaftar masih sedikit", konteks: `${a.judul} baru terisi ${Math.round((j / k) * 100)}% padahal tinggal kurang dari seminggu. Pertimbangkan kode promo atau promosi ulang.`, aksiLabel: "Kelola acara", aksiUrl: `/penyelenggara-panel/acara/${a.id}`, kunci: `sepi-${a.id}` });
  }

  // 5. Acara selesai → status SELESAI + ajakan ulasan
  const selesai = await db.acara.findMany({ where: { status: "TERBIT", selesai: { lt: now } }, include: { pendaftaran: { where: { status: "LUNAS" }, include: { tiket: true } } } });
  for (const a of selesai) {
    await db.acara.update({ where: { id: a.id }, data: { status: "SELESAI" } });
    for (const p of a.pendaftaran)
      if (p.tiket.some((t) => t.checkInPada))
        await kirimNotifikasi({ userId: p.pesertaId, tingkat: "TINDAKAN", judul: "Bagaimana acaranya?", konteks: `Beri ulasan untuk ${a.judul} agar peserta lain terbantu memilih.`, aksiLabel: "Beri ulasan", aksiUrl: `/acara/${a.slug}#ulasan`, kunci: `ulasan-${p.id}` });
  }

  // 6. Pencairan dana setelah jendela komplain
  const cair = await db.acara.findMany({ where: { status: "SELESAI", danaDicairkan: false, selesai: { lt: new Date(now.getTime() - JENDELA_KOMPLAIN_JAM * 3600e3) } }, include: { pendaftaran: { where: { status: { in: ["LUNAS", "REFUND"] } } }, penyelenggara: true } });
  for (const a of cair) await cairkanAcara(a.id);

  // 7. Tawaran daftar tunggu yang tidak diambil dalam 24 jam → tawarkan ke berikutnya
  const basi = await db.daftarTunggu.findMany({ where: { status: "DITAWARI", ditawariPada: { lt: new Date(now.getTime() - 864e5) } } });
  for (const d of basi) {
    await db.daftarTunggu.update({ where: { id: d.id }, data: { status: "SELESAI" } });
    const { tawarkanDaftarTunggu } = await import("@/lib/services/pendaftaran");
    await tawarkanDaftarTunggu(d.jenisTiketId);
  }

  // 8. Review tertunda > 24 jam → admin
  const tertunda = await db.acara.count({ where: { status: "MENUNGGU_REVIEW", createdAt: { lt: new Date(now.getTime() - 864e5) } } });
  if (tertunda) await notifAdmin("Acara menunggu review > 24 jam", `${tertunda} acara belum ditinjau.`, "/admin/moderasi", `review24-${now.toISOString().slice(0, 10)}`);
}

/** Pindahkan dana acara dari saldo tertahan ke saldo tersedia setelah dipotong fee. */
export async function cairkanAcara(acaraId: string) {
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { pendaftaran: { where: { status: { in: ["LUNAS", "REFUND"] } } }, penyelenggara: true } });
  if (!a || a.danaDicairkan) return null;
  const bruto = a.pendaftaran.reduce((s, p) => s + p.total - p.refund, 0);
  const { fee, bersih } = hitungPencairan(bruto);
  const ok = await db.acara.updateMany({ where: { id: a.id, danaDicairkan: false }, data: { danaDicairkan: true } });
  if (ok.count !== 1) return null;
  await db.penyelenggara.update({ where: { id: a.penyelenggaraId }, data: { saldoTertahan: { decrement: bruto }, saldoTersedia: { increment: bersih } } });
  await audit(null, "CAIR", a.id, { bruto, fee, bersih });
  if (bruto > 0)
    await kirimNotifikasi({ userId: a.penyelenggara.ownerId, tingkat: "INFO", judul: "Dana acara sudah cair", konteks: `${a.judul}: ${rupiahPenuh(bersih)} masuk saldo tersedia (fee platform ${rupiahPenuh(fee)}).`, aksiLabel: "Lihat keuangan", aksiUrl: "/penyelenggara-panel/keuangan", kunci: `cair-${a.id}` });
  return { bruto, fee, bersih };
}
