"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { acaraSchema, galatPertama, promoSchema } from "@/lib/validators";
import { dariZona, slugify } from "@/lib/format";
import { acak } from "@/lib/utils";
import { audit } from "@/lib/services/audit";
import { notifAdmin, kirimNotifikasi } from "@/lib/services/notifikasi";
import { batalkanAcara, GagalDaftar, konfirmasiOlehPenyelenggara, tolakKlaim, tawarkanDaftarTunggu } from "@/lib/services/pendaftaran";
import { checkIn as layananCheckIn, GagalOperasi, terbitkanSertifikat, type HasilCheckIn } from "@/lib/services/operasional";
import { sekarang } from "@/lib/services/jam";
import { MODE_BAYAR } from "@/lib/constants";

type S = { galat?: string; ok?: boolean } | undefined;
const pesan = (url: string, p: string, galat = false) => `${url}${url.includes("?") ? "&" : "?"}${galat ? "galat" : "pesan"}=${encodeURIComponent(p)}`;

function bacaFormAcara(fd: FormData) {
  return acaraSchema.safeParse({
    ...Object.fromEntries(Array.from(fd.entries()).filter(([k]) => !k.startsWith("tiket"))),
    adaSertifikat: fd.get("adaSertifikat") === "on",
    tiketNama: fd.getAll("tiketNama"),
    tiketHarga: fd.getAll("tiketHarga"),
    tiketKuota: fd.getAll("tiketKuota"),
  });
}

/** Simpan acara baru atau ubah acara. Aksi: "draf" | "terbit". */
export async function simpanAcara(acaraId: string | null, _: S, fd: FormData): Promise<S> {
  const { user, peny } = await wajibPenyelenggara();
  const p = bacaFormAcara(fd);
  if (!p.success) return { galat: galatPertama(p.error) };
  const d = p.data;
  const aksi = String(fd.get("aksi") ?? "draf");
  const mulai = dariZona(d.tanggal, d.jamMulai, d.zonaWaktu);
  const selesai = dariZona(d.tanggalSelesai || d.tanggal, d.jamSelesai, d.zonaWaktu);
  const now = await sekarang();
  if (selesai <= mulai) return { galat: "Waktu selesai harus setelah waktu mulai." };
  if (mulai <= now) return { galat: "Tanggal acara harus di masa depan." };
  if (d.tiketHarga.some((h) => h > 0) && MODE_BAYAR === "manual" && !peny.noRekening && aksi === "terbit")
    return { galat: "Isi rekening bank di menu Profil & Rekening dulu sebelum menerbitkan acara berbayar." };

  const status = aksi === "terbit" ? (peny.statusVerifikasi === "TERVERIFIKASI" ? "TERBIT" : "MENUNGGU_REVIEW") : "DRAF";
  const data = {
    judul: d.judul, jenis: d.jenis, kategoriId: d.kategoriId, format: d.format, deskripsi: d.deskripsi,
    agenda: JSON.stringify(d.agenda.split("\n").map((s) => s.trim()).filter(Boolean)),
    mulai, selesai, zonaWaktu: d.zonaWaktu,
    provinsiId: d.format === "DARING" ? null : d.provinsiId ?? null, kota: d.format === "DARING" ? null : d.kota || null, alamat: d.format === "DARING" ? null : d.alamat || null,
    linkDaring: d.format === "LURING" ? null : d.linkDaring || null, tingkat: d.tingkat, jamPelajaran: d.jamPelajaran, adaSertifikat: d.adaSertifikat,
    sertifikatSemuaLunas: d.jenis === "WEBINAR",
  };
  const pembicara = d.pembicara.split("\n").map((s) => s.trim()).filter(Boolean).map((s, urutan) => {
    const [nama, ...j] = s.split(/\s[–-]\s/);
    return { nama: nama!.trim(), jabatan: j.join(" - ").trim(), urutan };
  });

  let id = acaraId;
  if (!acaraId) {
    const a = await db.acara.create({
      data: {
        ...data, status, penyelenggaraId: peny.id, slug: `${slugify(d.judul)}-${acak(4, "abcdefghjkmnpqrstuvwxyz23456789")}`,
        pembicara: { create: pembicara },
        jenisTiket: { create: d.tiketNama.map((nama, i) => ({ nama, harga: d.tiketHarga[i]!, kuota: d.tiketKuota[i]! })) },
      },
    });
    id = a.id;
    await audit(user.id, "BUAT_ACARA", a.id, { status });
  } else {
    const lama = await db.acara.findUnique({ where: { id: acaraId }, include: { jenisTiket: true } });
    if (!lama || lama.penyelenggaraId !== peny.id) return { galat: "Acara tidak ditemukan." };
    if (["DIBATALKAN", "SELESAI"].includes(lama.status)) return { galat: "Acara yang sudah selesai/dibatalkan tidak bisa diubah." };
    const nStatus = lama.status === "TERBIT" ? "TERBIT" : status;
    try {
      await db.$transaction(async (tx) => {
        await tx.acara.update({ where: { id: acaraId }, data: { ...data, status: nStatus, alasanPenolakan: null } });
        await tx.pembicara.deleteMany({ where: { acaraId } });
        if (pembicara.length) await tx.pembicara.createMany({ data: pembicara.map((x) => ({ ...x, acaraId })) });
        // Tiket diperbarui sesuai urutan; kuota tidak boleh di bawah yang sudah terjual, harga terkunci setelah ada penjualan.
        for (const [i, nama] of d.tiketNama.entries()) {
          const t = lama.jenisTiket[i];
          if (t) {
            if (d.tiketKuota[i]! < t.terjual) throw new GagalOperasi(`Kuota ${t.nama} tidak boleh di bawah ${t.terjual} yang sudah terjual.`);
            await tx.jenisTiket.update({ where: { id: t.id }, data: { nama, kuota: d.tiketKuota[i]!, ...(t.terjual === 0 ? { harga: d.tiketHarga[i]! } : {}) } });
          } else await tx.jenisTiket.create({ data: { acaraId, nama, harga: d.tiketHarga[i]!, kuota: d.tiketKuota[i]! } });
        }
      });
    } catch (e) {
      if (e instanceof GagalOperasi) return { galat: e.message };
      throw e;
    }
    for (const t of lama.jenisTiket) await tawarkanDaftarTunggu(t.id);
    await audit(user.id, "UBAH_ACARA", acaraId, { status: nStatus });
  }
  if (status === "MENUNGGU_REVIEW") await notifAdmin("Acara menunggu review", `${d.judul} dari ${peny.nama} menunggu persetujuan.`, "/admin/moderasi", `review-${id}`);
  if (status === "TERBIT" && !acaraId) await beritahuPeminat(id!);
  revalidatePath("/acara");
  redirect(pesan(`/penyelenggara-panel/acara/${id}`, status === "TERBIT" ? "Acara tersimpan dan tampil di katalog." : status === "MENUNGGU_REVIEW" ? "Acara dikirim untuk ditinjau admin. Akan tampil setelah lembaga Anda terverifikasi." : "Draf tersimpan."));
}

/** Kirim PELUANG ke peserta yang minatnya cocok dengan kategori acara baru. */
async function beritahuPeminat(acaraId: string) {
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { kategori: true } });
  if (!a) return;
  const peserta = await db.user.findMany({ where: { role: "PESERTA", minat: { contains: `"${a.kategori.slug}"` } }, select: { id: true, provinsiId: true }, take: 500 });
  for (const p of peserta) {
    if (a.format === "LURING" && a.provinsiId && p.provinsiId && p.provinsiId !== a.provinsiId) continue;
    await kirimNotifikasi({ userId: p.id, tingkat: "PELUANG", judul: "Acara baru sesuai minat Anda", konteks: `${a.judul} (${a.kategori.nama}).`, aksiLabel: "Lihat acara", aksiUrl: `/acara/${a.slug}`, kunci: `baru-${a.id}` });
  }
}

export async function terbitkanDraf(acaraId: string) {
  const { user, peny } = await wajibPenyelenggara();
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { jenisTiket: true } });
  const url = `/penyelenggara-panel/acara/${acaraId}`;
  if (!a || a.penyelenggaraId !== peny.id || !["DRAF", "DITOLAK"].includes(a.status)) redirect(pesan(url, "Acara tidak bisa diterbitkan.", true));
  if (a.mulai <= (await sekarang())) redirect(pesan(url, "Tanggal acara sudah lewat. Ubah tanggalnya dulu.", true));
  if (MODE_BAYAR === "manual" && a.jenisTiket.some((t) => t.harga > 0) && !peny.noRekening) redirect(pesan(url, "Isi rekening bank di menu Profil & Rekening dulu.", true));
  const status = peny.statusVerifikasi === "TERVERIFIKASI" ? "TERBIT" : "MENUNGGU_REVIEW";
  await db.acara.update({ where: { id: acaraId }, data: { status, alasanPenolakan: null } });
  await audit(user.id, "TERBITKAN_ACARA", acaraId, { status });
  if (status === "MENUNGGU_REVIEW") await notifAdmin("Acara menunggu review", `${a.judul} dari ${peny.nama} menunggu persetujuan.`, "/admin/moderasi", `review-${a.id}`);
  else await beritahuPeminat(acaraId);
  revalidatePath("/acara");
  redirect(pesan(url, status === "TERBIT" ? "Acara terbit dan tampil di katalog." : "Acara dikirim untuk ditinjau admin."));
}

export async function batalkanAcaraAksi(acaraId: string, fd: FormData) {
  const { user, peny } = await wajibPenyelenggara();
  const a = await db.acara.findUnique({ where: { id: acaraId } });
  const url = `/penyelenggara-panel/acara/${acaraId}`;
  if (!a || a.penyelenggaraId !== peny.id) redirect("/penyelenggara-panel/acara");
  const alasan = String(fd.get("alasan") ?? "").trim() || "Tidak disebutkan";
  try { await batalkanAcara(acaraId, user.id, alasan.slice(0, 300)); } catch (e) { if (e instanceof GagalDaftar) redirect(pesan(url, e.message, true)); throw e; }
  revalidatePath("/acara");
  redirect(pesan(url, "Acara dibatalkan. Semua peserta diberi tahu dan refund penuh dicatat."));
}

export async function duplikatAcara(acaraId: string) {
  const { user, peny } = await wajibPenyelenggara();
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { jenisTiket: true, pembicara: true } });
  if (!a || a.penyelenggaraId !== peny.id) redirect("/penyelenggara-panel/acara");
  const geser = 7 * 864e5;
  const b = await db.acara.create({
    data: {
      penyelenggaraId: peny.id, judul: a.judul, slug: `${slugify(a.judul)}-${acak(4, "abcdefghjkmnpqrstuvwxyz23456789")}`, jenis: a.jenis, kategoriId: a.kategoriId, format: a.format,
      deskripsi: a.deskripsi, agenda: a.agenda, mulai: new Date(Math.max(+a.mulai, Date.now()) + geser), selesai: new Date(Math.max(+a.mulai, Date.now()) + geser + (+a.selesai - +a.mulai)),
      zonaWaktu: a.zonaWaktu, provinsiId: a.provinsiId, kota: a.kota, alamat: a.alamat, lat: a.lat, lng: a.lng, linkDaring: a.linkDaring, tingkat: a.tingkat,
      adaSertifikat: a.adaSertifikat, sertifikatSemuaLunas: a.sertifikatSemuaLunas, jamPelajaran: a.jamPelajaran, status: "DRAF",
      pembicara: { create: a.pembicara.map(({ nama, jabatan, urutan }) => ({ nama, jabatan, urutan })) },
      jenisTiket: { create: a.jenisTiket.map(({ nama, harga, kuota }) => ({ nama, harga, kuota })) },
    },
  });
  await audit(user.id, "DUPLIKAT_ACARA", b.id, { dari: a.id });
  redirect(pesan(`/penyelenggara-panel/acara/${b.id}/ubah`, "Salinan dibuat sebagai draf. Periksa tanggalnya lalu terbitkan."));
}

export async function tambahPromo(acaraId: string, fd: FormData) {
  const { user, peny } = await wajibPenyelenggara();
  const url = `/penyelenggara-panel/acara/${acaraId}`;
  const a = await db.acara.findUnique({ where: { id: acaraId } });
  if (!a || a.penyelenggaraId !== peny.id) redirect("/penyelenggara-panel/acara");
  const p = promoSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(pesan(url, galatPertama(p.error), true));
  const ada = await db.kodePromo.findUnique({ where: { acaraId_kode: { acaraId, kode: p.data.kode } } });
  if (ada) redirect(pesan(url, "Kode promo itu sudah ada.", true));
  await db.kodePromo.create({ data: { acaraId, kode: p.data.kode, tipe: p.data.tipe, nilai: p.data.nilai, kuota: p.data.kuota, berlakuHingga: dariZona(p.data.berlakuHingga, "23:59", a.zonaWaktu) } });
  await audit(user.id, "TAMBAH_PROMO", acaraId, { kode: p.data.kode });
  redirect(pesan(url, `Kode promo ${p.data.kode} aktif.`));
}

export async function hapusPromo(promoId: string) {
  const { peny } = await wajibPenyelenggara();
  const p = await db.kodePromo.findUnique({ where: { id: promoId }, include: { acara: true } });
  if (!p || p.acara.penyelenggaraId !== peny.id) return;
  await db.kodePromo.delete({ where: { id: promoId } });
  revalidatePath(`/penyelenggara-panel/acara/${p.acaraId}`);
}

export async function konfirmasiBayar(kode: string, kembali: string) {
  const { user, peny } = await wajibPenyelenggara();
  try { await konfirmasiOlehPenyelenggara(kode, peny.id, user.id); } catch (e) { if (e instanceof GagalDaftar) redirect(pesan(kembali, e.message, true)); throw e; }
  redirect(pesan(kembali, `Pembayaran ${kode} dikonfirmasi. E-tiket terkirim ke peserta.`));
}

export async function tolakBayar(kode: string, kembali: string) {
  const { user, peny } = await wajibPenyelenggara();
  try { await tolakKlaim(kode, peny.id, user.id); } catch (e) { if (e instanceof GagalDaftar) redirect(pesan(kembali, e.message, true)); throw e; }
  redirect(pesan(kembali, `Peserta ${kode} diminta memeriksa ulang transfernya.`));
}

export async function kirimPengumuman(acaraId: string, fd: FormData) {
  const { user, peny } = await wajibPenyelenggara();
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { pendaftaran: { where: { status: "LUNAS" } } } });
  const url = `/penyelenggara-panel/pendaftar?acara=${acaraId}`;
  if (!a || a.penyelenggaraId !== peny.id) redirect("/penyelenggara-panel/pendaftar");
  const isi = String(fd.get("isi") ?? "").trim();
  if (isi.length < 10 || isi.length > 1000) redirect(pesan(url, "Pengumuman 10–1000 karakter.", true));
  for (const p of a.pendaftaran) await kirimNotifikasi({ userId: p.pesertaId, tingkat: "INFO", judul: `Pengumuman: ${a.judul}`, konteks: isi, aksiLabel: "Lihat tiket", aksiUrl: "/akun/tiket", luar: true });
  await audit(user.id, "PENGUMUMAN", acaraId, { jumlah: a.pendaftaran.length });
  redirect(pesan(url, `Pengumuman terkirim ke ${a.pendaftaran.length} peserta.`));
}

export async function checkInAksi(acaraId: string, input: string): Promise<HasilCheckIn> {
  const { user, peny } = await wajibPenyelenggara();
  return layananCheckIn(input, acaraId, peny.id, user.id);
}

export async function terbitkanSertifikatAksi(acaraId: string) {
  const { user, peny } = await wajibPenyelenggara();
  let n = 0;
  try { n = await terbitkanSertifikat(acaraId, peny.id, user.id); } catch (e) { if (e instanceof GagalOperasi) redirect(pesan("/penyelenggara-panel/sertifikat", e.message, true)); throw e; }
  redirect(pesan("/penyelenggara-panel/sertifikat", n ? `${n} sertifikat diterbitkan dan dikirim ke peserta.` : "Tidak ada peserta baru yang memenuhi syarat."));
}

export async function simpanProfil(fd: FormData) {
  const { user, peny } = await wajibPenyelenggara();
  const s = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
  const rek = s("noRekening", 30).replace(/[^0-9]/g, "");
  const prov = Number(fd.get("provinsiId"));
  await db.penyelenggara.update({
    where: { id: peny.id },
    data: { deskripsi: s("deskripsi", 2000), kota: s("kota", 60), nib: s("nib", 20) || null, bank: s("bank", 40) || null, noRekening: rek || null, atasNama: s("atasNama", 80) || null, provinsiId: Number.isInteger(prov) && prov > 0 ? prov : null },
  });
  await audit(user.id, "UBAH_PROFIL", peny.id, { rekeningDiubah: rek !== (peny.noRekening ?? "") });
  redirect(pesan("/penyelenggara-panel/profil", "Profil tersimpan."));
}

export async function ajukanPencairan() {
  const { user, peny } = await wajibPenyelenggara();
  if (peny.saldoTersedia <= 0 || !peny.noRekening) redirect(pesan("/penyelenggara-panel/keuangan", "Saldo kosong atau rekening belum diisi.", true));
  const ok = await db.penyelenggara.updateMany({ where: { id: peny.id, saldoTersedia: peny.saldoTersedia }, data: { saldoTersedia: 0 } });
  if (ok.count === 1) {
    await db.pencairan.create({ data: { penyelenggaraId: peny.id, jumlah: peny.saldoTersedia } });
    await audit(user.id, "AJUKAN_PENCAIRAN", peny.id, { jumlah: peny.saldoTersedia });
    await notifAdmin("Permintaan pencairan dana", `${peny.nama} mengajukan pencairan.`, "/admin/keuangan");
  }
  redirect(pesan("/penyelenggara-panel/keuangan", "Pencairan diajukan dan akan ditransfer ke rekening Anda."));
}

export async function hapusDraf(acaraId: string) {
  const { user, peny } = await wajibPenyelenggara();
  const a = await db.acara.findUnique({ where: { id: acaraId }, include: { _count: { select: { pendaftaran: true } } } });
  if (!a || a.penyelenggaraId !== peny.id || a.status !== "DRAF" || a._count.pendaftaran > 0) redirect("/penyelenggara-panel/acara");
  await db.acara.delete({ where: { id: acaraId } });
  await audit(user.id, "HAPUS_DRAF", acaraId, { judul: a.judul });
  redirect(pesan("/penyelenggara-panel/acara", "Draf dihapus."));
}
