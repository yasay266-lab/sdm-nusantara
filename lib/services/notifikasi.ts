import { db } from "@/lib/db";
import type { TingkatNotif } from "@/lib/constants";
import { dalamJamTenang } from "@/lib/services/aturan";
import { sekarang } from "@/lib/services/jam";

type Kirim = {
  userId: string;
  tingkat: TingkatNotif;
  judul: string;
  konteks: string;
  aksiLabel?: string;
  aksiUrl?: string;
  /** Kunci unik untuk pemicu otomatis agar tidak terkirim dua kali. */
  kunci?: string;
  /** Tulis juga ke Outbox email/WhatsApp (simulasi). Otomatis untuk KRITIS. */
  luar?: boolean;
};

/**
 * Buat notifikasi dalam aplikasi, dan bila perlu tulis pesan email/WhatsApp ke
 * OutboxPesan (simulasi pengiriman). Pesan luar menghormati jam tenang pengguna,
 * kecuali tingkat KRITIS.
 */
export async function kirimNotifikasi(n: Kirim) {
  if (n.kunci) {
    const ada = await db.notifikasi.findUnique({ where: { userId_kunci: { userId: n.userId, kunci: n.kunci } } });
    if (ada) return;
  }
  await db.notifikasi.create({
    data: { userId: n.userId, tingkat: n.tingkat, judul: n.judul, konteks: n.konteks, aksiLabel: n.aksiLabel, aksiUrl: n.aksiUrl, kunci: n.kunci },
  });
  if (!(n.luar || n.tingkat === "KRITIS")) return;
  const u = await db.user.findUnique({ where: { id: n.userId } });
  if (!u) return;
  const now = await sekarang();
  const jamWib = (now.getUTCHours() + 7) % 24;
  const tenang = n.tingkat !== "KRITIS" && dalamJamTenang(jamWib, u.jamTenangMulai, u.jamTenangSelesai);
  const isi = `${n.judul}. ${n.konteks}`;
  const status = tenang ? "DITUNDA_JAM_TENANG" : "TERKIRIM";
  const rows = [];
  if (u.notifEmail) rows.push({ kanal: "EMAIL", tujuan: u.email, isi, status, waktu: now });
  if (u.notifWa && u.telepon) rows.push({ kanal: "WHATSAPP", tujuan: u.telepon, isi, status, waktu: now });
  if (rows.length) await db.outboxPesan.createMany({ data: rows });
}

/** Kirim pesan langsung ke alamat (mis. peserta tamu yang menulis email/WA berbeda). */
export async function kirimLuar(email: string, wa: string | null, isi: string) {
  const now = await sekarang();
  await db.outboxPesan.createMany({
    data: [
      { kanal: "EMAIL", tujuan: email, isi, waktu: now },
      ...(wa ? [{ kanal: "WHATSAPP", tujuan: wa, isi, waktu: now }] : []),
    ],
  });
}

export async function notifAdmin(judul: string, konteks: string, aksiUrl: string, kunci?: string) {
  const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  for (const a of admins) await kirimNotifikasi({ userId: a.id, tingkat: "TINDAKAN", judul, konteks, aksiLabel: "Tinjau", aksiUrl, kunci });
}
