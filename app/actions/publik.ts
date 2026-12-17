"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { daftarAcaraSchema, galatPertama, kontakSchema, laporanSchema, metodeSchema, ulasanSchema } from "@/lib/validators";
import { batalkanOlehPeserta, buatPendaftaran, GagalDaftar, gantiMetode, klaimBayar, konfirmasiPembayaran, masukDaftarTunggu } from "@/lib/services/pendaftaran";
import { MODE_BAYAR } from "@/lib/constants";
import { laporkanAcara } from "@/lib/services/operasional";
import { notifAdmin } from "@/lib/services/notifikasi";
import { audit } from "@/lib/services/audit";

type S = { galat?: string; ok?: boolean } | undefined;

async function wajibUser() {
  const s = await auth();
  if (!s?.user?.id) redirect("/masuk");
  return s.user;
}

export async function kirimKontak(_: S, fd: FormData): Promise<S> {
  const p = kontakSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { galat: galatPertama(p.error) };
  await db.kontak.create({ data: p.data });
  await notifAdmin("Pesan baru dari formulir kontak", `${p.data.nama} (${p.data.lembaga}) mengirim pesan.`, "/admin/kontak");
  return { ok: true };
}

export async function daftarAcara(_: S, fd: FormData): Promise<S> {
  const u = await wajibUser();
  const p = daftarAcaraSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { galat: galatPertama(p.error) };
  let kode: string;
  try {
    kode = (await buatPendaftaran(u.id, p.data)).kode;
  } catch (e) {
    if (e instanceof GagalDaftar) return { galat: e.message };
    throw e;
  }
  redirect(`/bayar/${kode}`);
}

export async function pilihMetode(kode: string, fd: FormData) {
  const u = await wajibUser();
  const m = metodeSchema.safeParse(fd.get("metode"));
  if (!m.success) return;
  try { await gantiMetode(kode, u.id, m.data); } catch { /* tagihan sudah tidak aktif */ }
  revalidatePath(`/bayar/${kode}`);
}

/** Simulasi: di produksi status LUNAS datang dari webhook payment gateway. */
export async function simulasiBayar(kode: string) {
  if (MODE_BAYAR !== "simulasi") throw new Error("Simulasi pembayaran tidak aktif");
  const u = await wajibUser();
  const p = await db.pendaftaran.findUnique({ where: { kode } });
  if (!p || p.pesertaId !== u.id) redirect("/akun/tiket");
  try {
    await konfirmasiPembayaran(kode, "SIMULASI_PESERTA");
  } catch (e) {
    if (e instanceof GagalDaftar) redirect(`/bayar/${kode}?galat=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/akun/tiket?baru=${kode}`);
}

export async function sudahTransfer(kode: string) {
  const u = await wajibUser();
  try {
    await klaimBayar(kode, u.id);
  } catch (e) {
    if (e instanceof GagalDaftar) redirect(`/bayar/${kode}?galat=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/bayar/${kode}?pesan=${encodeURIComponent("Terima kasih. Penyelenggara akan memeriksa transfer Anda dan e-tiket terbit setelah dikonfirmasi.")}`);
}

export async function batalkanPendaftaran(kode: string) {
  const u = await wajibUser();
  let pesan: string;
  try {
    const r = await batalkanOlehPeserta(kode, u.id);
    pesan = r.refund > 0 ? `Pendaftaran dibatalkan. Refund Rp ${r.refund.toLocaleString("id-ID")} (${r.persen}%) diproses.` : "Pendaftaran dibatalkan.";
  } catch (e) {
    if (e instanceof GagalDaftar) redirect(`/akun/tiket?galat=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/akun/tiket?pesan=${encodeURIComponent(pesan)}`);
}

export async function ubahNamaTiket(tiketId: string, fd: FormData) {
  const u = await wajibUser();
  const nama = String(fd.get("nama") ?? "").trim();
  const t = await db.tiket.findUnique({ where: { id: tiketId }, include: { pendaftaran: true, sertifikat: true } });
  if (!t || t.pendaftaran.pesertaId !== u.id || t.sertifikat || nama.length < 3 || nama.length > 80) redirect("/akun/tiket?galat=Nama%20tidak%20bisa%20diubah");
  await db.tiket.update({ where: { id: tiketId }, data: { namaPemegang: nama } });
  await audit(u.id, "UBAH_NAMA_TIKET", t.kode, { nama });
  redirect("/akun/tiket?pesan=Nama%20pemegang%20tiket%20diperbarui");
}

export async function toggleFavorit(acaraId: string, slug: string) {
  const u = await wajibUser();
  const ada = await db.favorit.findUnique({ where: { pesertaId_acaraId: { pesertaId: u.id, acaraId } } });
  if (ada) await db.favorit.delete({ where: { pesertaId_acaraId: { pesertaId: u.id, acaraId } } });
  else await db.favorit.create({ data: { pesertaId: u.id, acaraId } });
  revalidatePath(`/acara/${slug}`);
}

export async function gabungDaftarTunggu(jenisTiketId: string, slug: string) {
  const u = await wajibUser();
  await masukDaftarTunggu(jenisTiketId, u.id);
  redirect(`/acara/${slug}?pesan=${encodeURIComponent("Anda masuk daftar tunggu. Kami kabari bila ada kursi kosong.")}`);
}

export async function kirimUlasan(acaraId: string, slug: string, fd: FormData) {
  const u = await wajibUser();
  const p = ulasanSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/acara/${slug}?galat=${encodeURIComponent(galatPertama(p.error))}#ulasan`);
  const hadir = await db.tiket.findFirst({ where: { checkInPada: { not: null }, pendaftaran: { acaraId, pesertaId: u.id, status: "LUNAS" } } });
  if (!hadir) redirect(`/acara/${slug}?galat=${encodeURIComponent("Hanya peserta yang hadir yang bisa memberi ulasan.")}#ulasan`);
  await db.ulasan.upsert({ where: { acaraId_pesertaId: { acaraId, pesertaId: u.id } }, create: { acaraId, pesertaId: u.id, ...p.data }, update: p.data });
  redirect(`/acara/${slug}?pesan=${encodeURIComponent("Terima kasih atas ulasan Anda.")}#ulasan`);
}

export async function laporkan(acaraId: string, slug: string, fd: FormData) {
  const u = await wajibUser();
  const p = laporanSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/acara/${slug}?galat=${encodeURIComponent(galatPertama(p.error))}`);
  await laporkanAcara(acaraId, u.id, p.data.alasan);
  redirect(`/acara/${slug}?pesan=${encodeURIComponent("Laporan terkirim. Tim admin akan meninjaunya.")}`);
}
