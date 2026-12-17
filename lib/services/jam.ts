import { db } from "@/lib/db";

/**
 * Jam platform. Di produksi sama dengan jam server; panel simulasi admin bisa
 * "memajukan waktu" untuk demo dengan menyimpan offset di tabel Pengaturan.
 */
export async function sekarang(): Promise<Date> {
  const p = await db.pengaturan.findUnique({ where: { kunci: "offsetWaktuMs" } });
  return new Date(Date.now() + (p ? Number(p.nilai) || 0 : 0));
}

export async function majukanWaktu(ms: number) {
  const p = await db.pengaturan.findUnique({ where: { kunci: "offsetWaktuMs" } });
  const nilai = String((p ? Number(p.nilai) || 0 : 0) + ms);
  await db.pengaturan.upsert({ where: { kunci: "offsetWaktuMs" }, create: { kunci: "offsetWaktuMs", nilai }, update: { nilai } });
}

export async function resetWaktu() {
  await db.pengaturan.deleteMany({ where: { kunci: "offsetWaktuMs" } });
}
