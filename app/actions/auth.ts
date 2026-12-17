"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { daftarAkunSchema, galatPertama } from "@/lib/validators";
import { slugify } from "@/lib/format";
import { acak } from "@/lib/utils";
import { audit } from "@/lib/services/audit";
import { notifAdmin } from "@/lib/services/notifikasi";
import { BERANDA_ROLE } from "@/auth.config";

export type State = { galat?: string } | undefined;

export async function masuk(_: State, fd: FormData): Promise<State> {
  const email = String(fd.get("email") ?? "").toLowerCase().trim();
  const lanjut = String(fd.get("lanjut") ?? "");
  try {
    await signIn("credentials", { email, password: String(fd.get("password") ?? ""), redirect: false });
  } catch (e) {
    if (e instanceof AuthError) {
      return { galat: (e as AuthError & { code?: string }).code === "terlalu_banyak" ? "Terlalu banyak percobaan. Coba lagi 10 menit lagi." : "Email atau password salah." };
    }
    throw e;
  }
  const u = await db.user.findUnique({ where: { email }, select: { role: true } });
  redirect(lanjut.startsWith("/") && !lanjut.startsWith("//") ? lanjut : BERANDA_ROLE[u?.role ?? "PESERTA"] ?? "/");
}

export async function daftar(_: State, fd: FormData): Promise<State> {
  const raw = Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => v !== ""));
  const p = daftarAkunSchema.safeParse(raw);
  if (!p.success) return { galat: galatPertama(p.error) };
  const d = p.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { galat: "Email sudah terdaftar. Silakan masuk." };
  const u = await db.user.create({
    data: { nama: d.nama, email: d.email, telepon: d.telepon, passwordHash: await bcrypt.hash(d.password, 10), role: d.peran },
  });
  if (d.peran === "PENYELENGGARA") {
    const peny = await db.penyelenggara.create({
      data: { ownerId: u.id, nama: d.namaLembaga!, slug: slugify(d.namaLembaga!) + "-" + acak(4, "abcdefghjkmnpqrstuvwxyz23456789"), jenis: d.jenisLembaga!, kota: d.kotaLembaga ?? "", nib: d.nib },
    });
    await notifAdmin("Penyelenggara baru menunggu verifikasi", `${peny.nama} mendaftar dan menunggu verifikasi dokumen.`, "/admin/penyelenggara", `verif-${peny.id}`);
  }
  await audit(u.id, "DAFTAR_AKUN", u.id, { peran: d.peran });
  await signIn("credentials", { email: d.email, password: d.password, redirect: false });
  const lanjut = String(fd.get("lanjut") ?? "");
  redirect(lanjut.startsWith("/") && !lanjut.startsWith("//") ? lanjut : BERANDA_ROLE[d.peran]!);
}

export async function keluar() {
  await signOut({ redirectTo: "/" });
}
