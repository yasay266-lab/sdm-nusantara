import { auth } from "@/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/services/audit";

const sel = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;

/** Ekspor CSV pendaftar milik penyelenggara yang sedang masuk. */
export async function GET(req: Request) {
  const s = await auth();
  if (s?.user?.role !== "PENYELENGGARA") return new Response("Tidak diizinkan", { status: 403 });
  const peny = await db.penyelenggara.findUnique({ where: { ownerId: s.user.id } });
  if (!peny) return new Response("Tidak diizinkan", { status: 403 });
  const u = new URL(req.url).searchParams;
  const acara = u.get("acara"), status = u.get("status");
  const list = await db.pendaftaran.findMany({
    where: { acara: { penyelenggaraId: peny.id }, ...(acara ? { acaraId: acara } : {}), ...(status === "KONFIRMASI" ? { status: "MENUNGGU_BAYAR", klaimBayarPada: { not: null } } : status ? { status } : {}) },
    include: { acara: true, jenisTiket: true, tiket: true }, orderBy: { createdAt: "asc" },
  });
  const rows = [["kode", "nama", "email", "whatsapp", "instansi", "jabatan", "acara", "tiket", "jumlah", "total", "status", "hadir", "didaftarkan"]];
  for (const p of list) rows.push([p.kode, p.namaSertifikat, p.email, p.whatsapp, p.instansi, p.jabatan ?? "", p.acara.judul, p.jenisTiket.nama, String(p.jumlah), String(p.total), p.status, String(p.tiket.filter((t) => t.checkInPada).length), p.createdAt.toISOString()]);
  await audit(s.user.id, "EKSPOR_CSV", peny.id, { jumlah: list.length });
  return new Response("\uFEFF" + rows.map((r) => r.map(sel).join(",")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pendaftar.csv"` } });
}
