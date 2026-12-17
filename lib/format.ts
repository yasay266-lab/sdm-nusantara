import { format, formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

const OFFSET: Record<string, number> = { WIB: 7, WITA: 8, WIT: 9 };

/** Geser waktu UTC ke jam dinding zona acara (WIB/WITA/WIT) untuk ditampilkan. */
function keZona(d: Date, zona: string) {
  const off = OFFSET[zona] ?? 7;
  return new Date(d.getTime() + off * 3600e3 + d.getTimezoneOffset() * 60e3);
}

export const rupiah = (n: number) => (n === 0 ? "Gratis" : "Rp " + n.toLocaleString("id-ID"));
export const rupiahPenuh = (n: number) => "Rp " + n.toLocaleString("id-ID");

export const tanggal = (d: Date, zona = "WIB") => format(keZona(d, zona), "EEEE, d MMMM yyyy", { locale: id });
export const tanggalPendek = (d: Date, zona = "WIB") => format(keZona(d, zona), "d MMM yyyy", { locale: id });
export const jam = (d: Date, zona = "WIB") => format(keZona(d, zona), "HH.mm", { locale: id });
export const rentangJam = (a: Date, b: Date, zona: string) => `${jam(a, zona)}–${jam(b, zona)} ${zona}`;
export const waktuLengkap = (d: Date, zona = "WIB") => format(keZona(d, zona), "d MMM yyyy, HH.mm", { locale: id }) + " " + zona;
export const relatif = (d: Date, now = new Date()) =>
  formatDistanceToNow(d, { locale: id, addSuffix: true, includeSeconds: false }).replace("sekitar ", "") || now.toString();

/** Ubah input "YYYY-MM-DD" + "HH:mm" di zona acara menjadi Date UTC. */
export function dariZona(tgl: string, jamStr: string, zona: string) {
  const [y, m, d] = tgl.split("-").map(Number);
  const [h, mi] = jamStr.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h - (OFFSET[zona] ?? 7), mi));
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 70);

export const inisial = (nama: string) =>
  nama.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
