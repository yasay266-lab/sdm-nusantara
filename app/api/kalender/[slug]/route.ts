import { db } from "@/lib/db";

const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");

/** File .ics agar peserta bisa menambahkan acara ke Google Calendar/Outlook. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const a = await db.acara.findUnique({ where: { slug: (await params).slug }, include: { provinsi: true, penyelenggara: true } });
  if (!a || a.status !== "TERBIT") return new Response("Tidak ditemukan", { status: 404 });
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SDM Nusantara//ID", "BEGIN:VEVENT",
    `UID:${a.id}@sdmnusantara`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(a.mulai)}`, `DTEND:${f(a.selesai)}`,
    `SUMMARY:${esc(a.judul)}`, `DESCRIPTION:${esc(`Penyelenggara: ${a.penyelenggara.nama}`)}`,
    `LOCATION:${esc(a.format === "DARING" ? "Daring" : `${a.alamat}, ${a.kota}, ${a.provinsi?.nama}`)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${a.slug}.ics"` } });
}
