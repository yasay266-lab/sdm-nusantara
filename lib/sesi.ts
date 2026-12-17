import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/** Pengguna yang sedang masuk, atau null. */
export async function pengguna() {
  const s = await auth();
  if (!s?.user?.id) return null;
  return db.user.findUnique({ where: { id: s.user.id } });
}

export async function wajibMasuk(roles?: string[]) {
  const u = await pengguna();
  if (!u) redirect("/masuk");
  if (roles && !roles.includes(u.role)) redirect("/");
  return u;
}

/** Penyelenggara milik pengguna yang sedang masuk (wajib). */
export async function wajibPenyelenggara() {
  const u = await wajibMasuk(["PENYELENGGARA"]);
  const p = await db.penyelenggara.findUnique({ where: { ownerId: u.id } });
  if (!p) redirect("/daftar");
  return { user: u, peny: p };
}
