/**
 * Seed produksi: aman dijalankan berulang kali dan TIDAK menghapus data.
 * Mengisi 38 provinsi, 10 kategori, dan membuat akun admin pertama dari
 * variabel lingkungan ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAMA.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PROVINSI, KATEGORI } from "../lib/wilayah";

const db = new PrismaClient();
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-");

async function main() {
  for (const p of PROVINSI) await db.provinsi.upsert({ where: { id: p.id }, create: { ...p, slug: slugify(p.nama) }, update: { nama: p.nama, zona: p.zona } });
  for (const k of KATEGORI) await db.kategori.upsert({ where: { slug: k.slug }, create: k, update: { nama: k.nama, warna: k.warna } });

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw) {
    console.log("ADMIN_EMAIL/ADMIN_PASSWORD belum diisi, akun admin tidak dibuat.");
  } else if (pw.length < 10 && process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_PASSWORD minimal 10 karakter untuk produksi.");
  } else {
    const ada = await db.user.findUnique({ where: { email } });
    if (ada) {
      if (ada.role !== "ADMIN") await db.user.update({ where: { email }, data: { role: "ADMIN" } });
      console.log(`Admin ${email} sudah ada (password tidak diubah).`);
    } else {
      await db.user.create({ data: { email, nama: process.env.ADMIN_NAMA || "Admin", passwordHash: await bcrypt.hash(pw, 10), role: "ADMIN" } });
      console.log(`Admin ${email} dibuat.`);
    }
  }
  console.log(`Referensi siap: ${PROVINSI.length} provinsi, ${KATEGORI.length} kategori.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
