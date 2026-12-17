"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function tandaiDibaca() {
  const s = await auth();
  if (!s?.user?.id) return;
  await db.notifikasi.updateMany({ where: { userId: s.user.id, dibaca: false }, data: { dibaca: true } });
  revalidatePath("/", "layout");
}

export async function simpanPengaturan(fd: FormData) {
  const s = await auth();
  if (!s?.user?.id) return;
  const j = (k: string) => {
    const v = fd.get(k);
    if (v === null || v === "") return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 23 ? n : null;
  };
  const minat = fd.getAll("minat").map(String).filter((s) => /^[a-z0-9-]{2,40}$/.test(s));
  const prov = Number(fd.get("provinsiId"));
  await db.user.update({
    where: { id: s.user.id },
    data: { notifEmail: fd.get("notifEmail") === "on", notifWa: fd.get("notifWa") === "on", jamTenangMulai: j("jamTenangMulai"), jamTenangSelesai: j("jamTenangSelesai"), minat: JSON.stringify(minat), provinsiId: Number.isInteger(prov) && prov > 0 ? prov : null },
  });
  revalidatePath("/", "layout");
}
