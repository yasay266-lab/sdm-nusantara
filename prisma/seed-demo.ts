/**
 * Data contoh SDM Nusantara. Semua nama orang, lembaga, dan acara di sini
 * adalah DATA CONTOH untuk demo, bukan data sungguhan.
 * Tanggal acara dihitung relatif dari waktu seed agar selalu ada acara mendatang.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { PROVINSI, KATEGORI } from "../lib/wilayah";

const db = new PrismaClient();
const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let seedRnd = 42;
const rand = () => ((seedRnd = (seedRnd * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const acak = (n: number, set = HURUF) => Array.from({ length: n }, () => set[Math.floor(rand() * set.length)]).join("");
const pilih = <T,>(a: T[]) => a[Math.floor(rand() * a.length)]!;
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 70);
const OFF: Record<string, number> = { WIB: 7, WITA: 8, WIT: 9 };

const NOW = new Date();
/** Tanggal acara: hari ke-n dari sekarang, jam lokal zona. */
function hari(n: number, jamLokal: number, zona: string, menit = 0) {
  const d = new Date(Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate() + n, jamLokal - OFF[zona]!, menit));
  return d;
}

type Ev = {
  judul: string; jenis: string; kat: string; format: string; prov: number | null; kota: string | null; alamat: string | null;
  lat?: number; lng?: number; hari: number; jam: [number, number]; durasiHari?: number; zona: string; peny: number; jp: number; tingkat: string;
  tiket: [string, number, number][]; desk: string; agenda: string[]; spk: [string, string][]; semuaLunas?: boolean;
};

const PENY = [
  { nama: "Akademi HR Indonesia", jenis: "LEMBAGA_PELATIHAN", prov: 31, kota: "Jakarta Selatan", email: "penyelenggara@sdmnusantara.id", owner: "Rina Wulandari" },
  { nama: "Komunitas Rekruter Nusantara", jenis: "KOMUNITAS", prov: 32, kota: "Bandung", email: "rekruter@contoh.id", owner: "Dimas Hakim" },
  { nama: "LSP SDM Mandiri", jenis: "LEMBAGA_PELATIHAN", prov: 35, kota: "Surabaya", email: "lsp@contoh.id", owner: "Bambang Sutrisno" },
  { nama: "Safety First Training Center", jenis: "LEMBAGA_PELATIHAN", prov: 64, kota: "Balikpapan", email: "k3@contoh.id", owner: "Yohanes Lado" },
  { nama: "Asosiasi Aparatur Inovatif", jenis: "ASOSIASI", prov: 73, kota: "Makassar", email: "aparatur@contoh.id", owner: "Sitti Rahmah" },
  { nama: "DataHR Academy", jenis: "LEMBAGA_PELATIHAN", prov: 34, kota: "Yogyakarta", email: "datahr@contoh.id", owner: "Nadia Putri" },
  { nama: "Forum HR Sumatera", jenis: "ASOSIASI", prov: 12, kota: "Medan", email: "forumhr@contoh.id", owner: "Lestari Siregar" },
  { nama: "Bali Leadership Institute", jenis: "LEMBAGA_PELATIHAN", prov: 51, kota: "Denpasar", email: "bali@contoh.id", owner: "Made Ariasa" },
  { nama: "Pusat Karier Kampus Timur", jenis: "KAMPUS", prov: 94, kota: "Jayapura", email: "kampus@contoh.id", owner: "Yosua Wenda", menunggu: true },
];

const EVENTS: Ev[] = [
  { judul: "Strategic HR Business Partner: Dari Administrasi ke Mitra Strategis", jenis: "PELATIHAN", kat: "kepemimpinan", format: "LURING", prov: 31, kota: "Jakarta Selatan", alamat: "Hotel Ayana Midplaza, Jl. Jend. Sudirman Kav. 10-11", lat: -6.2088, lng: 106.8185, hari: 34, jam: [8, 16], durasiHari: 1, zona: "WIB", peny: 0, jp: 16, tingkat: "MENENGAH", tiket: [["Early Bird", 2750000, 20], ["Reguler", 3250000, 40]], desk: "Program dua hari untuk praktisi HR yang ingin berperan sebagai mitra strategis manajemen: membaca laporan bisnis, menyusun workforce plan, dan mempresentasikan inisiatif SDM dengan bahasa angka.", agenda: ["Peran HRBP dan model Ulrich", "Membaca laba rugi untuk praktisi HR", "Workforce planning berbasis data", "Studi kasus dan presentasi kelompok"], spk: [["Rina Wulandari", "HR Director perusahaan FMCG"], ["Andi Pratama", "Konsultan Organisasi"]] },
  { judul: "Webinar Gratis: Rekrutmen Berbasis Kompetensi di Era AI", jenis: "WEBINAR", kat: "rekrutmen-talenta", format: "DARING", prov: null, kota: null, alamat: null, hari: 22, jam: [13, 15], zona: "WIB", peny: 1, jp: 2, tingkat: "DASAR", tiket: [["Gratis", 0, 1000]], desk: "Menyusun wawancara berbasis kompetensi, memakai alat bantu AI untuk penyaringan CV tanpa bias, dan mengukur kualitas rekrutmen.", agenda: ["Kerangka kompetensi", "Wawancara berbasis perilaku (STAR)", "AI untuk screening: peluang dan risiko", "Tanya jawab"], spk: [["Dimas Hakim", "Talent Acquisition Lead"]], semuaLunas: true },
  { judul: "Sertifikasi BNSP Manajer SDM (Skema Okupasi)", jenis: "SERTIFIKASI", kat: "sertifikasi-bnsp", format: "HYBRID", prov: 35, kota: "Surabaya", alamat: "Graha Pena Lt. 5, Jl. Ahmad Yani 88", lat: -7.3216, lng: 112.7318, hari: 55, jam: [8, 17], durasiHari: 3, zona: "WIB", peny: 2, jp: 40, tingkat: "LANJUT", tiket: [["Reguler", 6500000, 30]], desk: "Pelatihan empat hari dan uji kompetensi oleh asesor BNSP untuk skema Manajer SDM. Peserta yang kompeten mendapat sertifikat BNSP yang berlaku tiga tahun.", agenda: ["Pra-asesmen dan portofolio", "Pelatihan unit kompetensi", "Uji tulis dan wawancara", "Pengumuman hasil"], spk: [["Bambang Sutrisno", "Asesor Kompetensi BNSP"]] },
  { judul: "Workshop K3 untuk Supervisor Lapangan", jenis: "WORKSHOP", kat: "k3", format: "LURING", prov: 64, kota: "Balikpapan", alamat: "Gran Senyiur Hotel, Jl. ARS Muhammad 7", lat: -1.2654, lng: 116.8312, hari: 41, jam: [8, 16], zona: "WITA", peny: 3, jp: 8, tingkat: "DASAR", tiket: [["Reguler", 1450000, 35]], desk: "Workshop praktis identifikasi bahaya (HIRADC), safety talk harian, dan investigasi insiden untuk supervisor di sektor tambang dan migas.", agenda: ["Regulasi K3 terbaru", "HIRADC langkah demi langkah", "Simulasi safety talk", "Investigasi insiden dengan metode 5 Why"], spk: [["Yohanes Lado", "Ahli K3 Umum"]] },
  { judul: "Seminar Nasional Pelayanan Publik Berbasis Digital", jenis: "SEMINAR", kat: "pelayanan-publik", format: "HYBRID", prov: 73, kota: "Makassar", alamat: "Gedung Rektorat Universitas Hasanuddin, Tamalanrea", lat: -5.1314, lng: 119.4881, hari: 48, jam: [9, 14], zona: "WITA", peny: 4, jp: 4, tingkat: "DASAR", tiket: [["Luring", 150000, 200], ["Daring", 0, 800]], desk: "Seminar untuk ASN dan pegawai BUMN/BUMD tentang transformasi layanan publik, kanal pengaduan digital, dan pengukuran kepuasan masyarakat.", agenda: ["Keynote: arah transformasi layanan publik", "Panel: praktik baik pemerintah daerah", "Sesi kelas: indeks kepuasan masyarakat"], spk: [["Dr. Sitti Rahmah", "Akademisi Administrasi Publik"], ["Arif Mansur", "Praktisi layanan publik daerah"]] },
  { judul: "People Analytics dengan Excel dan Power BI", jenis: "PELATIHAN", kat: "digital-data", format: "DARING", prov: null, kota: null, alamat: null, hari: 29, jam: [9, 12], zona: "WIB", peny: 5, jp: 12, tingkat: "MENENGAH", tiket: [["Early Bird", 650000, 50], ["Reguler", 850000, 100]], desk: "Empat sesi praktik membangun dashboard turnover, absensi, dan produktivitas karyawan dari data HRIS sederhana.", agenda: ["Membersihkan data HR", "Metrik turnover dan retensi", "Dashboard di Power BI", "Bercerita dengan data ke manajemen"], spk: [["Nadia Putri", "People Analytics Specialist"]] },
  { judul: "Penyusunan Peraturan Perusahaan dan PKB", jenis: "WORKSHOP", kat: "hukum-ketenagakerjaan", format: "LURING", prov: 32, kota: "Bandung", alamat: "Hotel Savoy Homann, Jl. Asia Afrika 112", lat: -6.9218, lng: 107.6061, hari: 62, jam: [8, 16], zona: "WIB", peny: 1, jp: 8, tingkat: "MENENGAH", tiket: [["Reguler", 1850000, 40]], desk: "Membedah kewajiban perusahaan, struktur peraturan perusahaan dan perjanjian kerja bersama, serta proses pengesahannya di dinas ketenagakerjaan.", agenda: ["Kerangka hukum terbaru", "Klausul wajib dan yang sering keliru", "Simulasi perundingan PKB"], spk: [["Hendra Gunawan, S.H.", "Praktisi Hukum Ketenagakerjaan"]] },
  { judul: "Coaching Skills for Leaders", jenis: "PELATIHAN", kat: "soft-skill", format: "LURING", prov: 51, kota: "Denpasar", alamat: "Prama Sanur Beach, Jl. Cemara, Sanur", lat: -8.6913, lng: 115.2633, hari: 77, jam: [9, 17], durasiHari: 1, zona: "WITA", peny: 7, jp: 16, tingkat: "MENENGAH", tiket: [["Reguler", 3900000, 24]], desk: "Pelatihan dua hari model GROW, mendengar aktif, dan memberi umpan balik yang membangun, dengan praktik coaching berpasangan.", agenda: ["Pola pikir coaching", "Model GROW", "Praktik berpasangan dan umpan balik"], spk: [["Made Ariasa", "Executive Coach"]] },
  { judul: "Manajemen Kinerja dengan OKR dan KPI", jenis: "SEMINAR", kat: "pengembangan-organisasi", format: "LURING", prov: 12, kota: "Medan", alamat: "JW Marriott Medan, Jl. Putri Hijau 10", lat: 3.5952, lng: 98.6722, hari: 44, jam: [9, 15], zona: "WIB", peny: 6, jp: 6, tingkat: "DASAR", tiket: [["Reguler", 450000, 150]], desk: "Kapan memakai OKR, kapan KPI, dan cara menyelaraskan sasaran individu dengan strategi perusahaan.", agenda: ["OKR vs KPI", "Menurunkan sasaran ke tim", "Review kinerja yang adil"], spk: [["Lestari Siregar", "Head of Performance Management"]] },
  { judul: "Kelas Payroll dan PPh 21 Tarif Efektif", jenis: "PELATIHAN", kat: "keuangan-payroll", format: "DARING", prov: null, kota: null, alamat: null, hari: 36, jam: [13, 16], zona: "WIB", peny: 0, jp: 6, tingkat: "DASAR", tiket: [["Reguler", 350000, 300]], desk: "Menghitung gaji, BPJS, dan PPh 21 dengan tarif efektif rata-rata, lengkap dengan template Excel siap pakai.", agenda: ["Komponen gaji dan BPJS", "PPh 21 tarif efektif bulanan", "Rekonsiliasi akhir tahun"], spk: [["Agus Salim", "Konsultan Pajak"]] },
  { judul: "Training of Trainers Fasilitator Internal", jenis: "PELATIHAN", kat: "pengembangan-organisasi", format: "LURING", prov: 34, kota: "Yogyakarta", alamat: "Royal Ambarrukmo, Jl. Laksda Adisucipto 81", lat: -7.7829, lng: 110.4013, hari: 84, jam: [8, 16], durasiHari: 2, zona: "WIB", peny: 5, jp: 24, tingkat: "LANJUT", tiket: [["Early Bird", 3200000, 15], ["Reguler", 3800000, 25]], desk: "Tiga hari menyiapkan karyawan senior menjadi fasilitator pelatihan internal: desain sesi, teknik fasilitasi, dan evaluasi Kirkpatrick.", agenda: ["Prinsip pembelajaran orang dewasa", "Desain sesi dan media", "Praktik mengajar dengan umpan balik", "Evaluasi pelatihan"], spk: [["Prof. Wahyu Hidayat", "Pakar Pendidikan Orang Dewasa"]] },
  // Acara lampau (untuk contoh sertifikat dan ulasan)
  { judul: "Onboarding Karyawan yang Membuat Betah", jenis: "WEBINAR", kat: "rekrutmen-talenta", format: "DARING", prov: null, kota: null, alamat: null, hari: -6, jam: [15, 17], zona: "WIB", peny: 1, jp: 2, tingkat: "DASAR", tiket: [["Gratis", 0, 500]], desk: "Merancang 90 hari pertama karyawan baru: program buddy, checklist, dan pengukuran keberhasilan onboarding.", agenda: ["Pre-boarding", "Program buddy", "Evaluasi 30-60-90 hari"], spk: [["Sarah Natalia", "Employee Experience Manager"]], semuaLunas: true },
  { judul: "Workshop Wawancara Kerja yang Efektif", jenis: "WORKSHOP", kat: "rekrutmen-talenta", format: "LURING", prov: 31, kota: "Jakarta Pusat", alamat: "Menara Thamrin Lt. 12, Jl. MH Thamrin 3", lat: -6.1862, lng: 106.8228, hari: -10, jam: [9, 15], zona: "WIB", peny: 0, jp: 6, tingkat: "DASAR", tiket: [["Reguler", 750000, 40]], desk: "Latihan menyusun pertanyaan, menilai jawaban, dan menghindari bias saat mewawancarai kandidat.", agenda: ["Struktur wawancara", "Rubrik penilaian", "Role play"], spk: [["Rina Wulandari", "HR Director perusahaan FMCG"]] },
];

// Acara tambahan agar katalog terasa nasional.
const TAMBAHAN: [string, string, string, string, number, string, string, number, number][] = [
  ["Kepemimpinan untuk Supervisor Baru", "PELATIHAN", "kepemimpinan", "LURING", 33, "Semarang", "Hotel Gumaya, Jl. Gajahmada 59", 1250000, 60],
  ["Employer Branding di Media Sosial", "WEBINAR", "rekrutmen-talenta", "DARING", 0, "", "", 0, 700],
  ["Ahli K3 Umum: Persiapan Sertifikasi", "SERTIFIKASI", "k3", "LURING", 16, "Palembang", "Hotel Aryaduta, Jl. POM IX", 5500000, 30],
  ["Digital HR: Memilih dan Menerapkan HRIS", "SEMINAR", "digital-data", "HYBRID", 36, "Tangerang Selatan", "ICE BSD, Jl. BSD Grand Boulevard", 200000, 250],
  ["Manajemen Kompensasi dan Benefit", "PELATIHAN", "keuangan-payroll", "LURING", 18, "Bandar Lampung", "Hotel Novotel, Jl. Gatot Subroto", 1650000, 40],
  ["Etika Pelayanan untuk Petugas Garda Depan", "WORKSHOP", "pelayanan-publik", "LURING", 71, "Manado", "Hotel Peninsula, Jl. Jend. Sudirman", 300000, 80],
  ["Komunikasi Asertif di Tempat Kerja", "WEBINAR", "soft-skill", "DARING", 0, "", "", 99000, 400],
  ["Asesor Kompetensi: Pelatihan dan Uji", "SERTIFIKASI", "sertifikasi-bnsp", "LURING", 63, "Banjarmasin", "Hotel Rattan Inn, Jl. A. Yani Km 5", 7200000, 25],
  ["Hubungan Industrial dan Penyelesaian Perselisihan", "SEMINAR", "hukum-ketenagakerjaan", "LURING", 13, "Padang", "Hotel Truntum, Jl. Gereja 34", 350000, 120],
  ["Change Management untuk Transformasi Organisasi", "PELATIHAN", "pengembangan-organisasi", "LURING", 52, "Mataram", "Hotel Lombok Raya, Jl. Panca Usaha", 2100000, 30],
  ["Talent Pool dan Rencana Suksesi", "WORKSHOP", "kepemimpinan", "HYBRID", 61, "Pontianak", "Hotel Mercure, Jl. Ahmad Yani", 950000, 50],
  ["Literasi Data untuk Staf HR", "PELATIHAN", "digital-data", "DARING", 0, "", "", 450000, 200],
  ["Pencegahan Kekerasan dan Pelecehan di Tempat Kerja", "WEBINAR", "hukum-ketenagakerjaan", "DARING", 0, "", "", 0, 900],
  ["Manajemen Stres dan Kesejahteraan Karyawan", "SEMINAR", "soft-skill", "LURING", 81, "Ambon", "Swiss-Belhotel Ambon, Jl. Benteng Kapaha", 175000, 100],
  ["Penyusunan Analisis Jabatan dan Beban Kerja", "WORKSHOP", "pelayanan-publik", "LURING", 94, "Jayapura", "Hotel Horison Kotaraja, Jl. Raya Abepura", 850000, 40],
  ["Budaya K3 untuk Industri Manufaktur", "PELATIHAN", "k3", "LURING", 36, "Cilegon", "Hotel Royal Krakatau, Jl. Raya Anyer", 1350000, 45],
  ["Negosiasi Gaji dan Penawaran Kerja", "WEBINAR", "rekrutmen-talenta", "DARING", 0, "", "", 50000, 500],
];

const PESERTA = ["Budi Santoso", "Siti Nurhaliza", "Ahmad Fauzi", "Dewi Lestari", "Rudi Hartono", "Maya Sari", "Fajar Nugroho", "Indah Permata", "Hendra Wijaya", "Putri Ayu", "Eko Prasetyo", "Ratna Dewi", "Yusuf Maulana", "Lina Marlina", "Agus Setiawan", "Wulan Sari", "Ricky Tambunan", "Nur Aini", "Joko Susilo", "Melati Kusuma", "Arif Rahman", "Fitri Handayani", "Kevin Sinaga", "Dina Paramitha", "Ketut Sudarsana"];
const INSTANSI = ["PT Sinar Mas Agro (contoh)", "Bank Daerah (contoh)", "RSUD Kota (contoh)", "PT Telekomunikasi (contoh)", "Pemkab (contoh)", "PT Manufaktur Jaya (contoh)", "Universitas Negeri (contoh)", "Startup Logistik (contoh)"];
const JABATAN = ["Staf HR", "HR Supervisor", "HR Manager", "Recruiter", "Kepala Bagian Umum", "Payroll Officer", "Training Officer"];

async function main() {
  if (process.env.IZINKAN_SEED_DEMO !== "ya" && process.env.NODE_ENV === "production") {
    throw new Error("Seed demo menghapus SEMUA data. Jalankan hanya di lokal, atau set IZINKAN_SEED_DEMO=ya bila benar-benar yakin.");
  }
  console.log("Menghapus data lama…");
  const tabel = ["sertifikat", "tiket", "pembayaran", "pendaftaran", "daftarTunggu", "kodePromo", "jenisTiket", "pembicara", "ulasan", "favorit", "laporan", "acara", "pencairan", "penyelenggara", "notifikasi", "outboxPesan", "kontak", "auditLog", "pengaturan", "user", "kategori", "provinsi"] as const;
  for (const t of tabel) await (db[t] as unknown as { deleteMany: () => Promise<unknown> }).deleteMany();

  await db.provinsi.createMany({ data: PROVINSI.map((p) => ({ ...p, slug: slugify(p.nama) })) });
  for (const k of KATEGORI) await db.kategori.create({ data: k });
  const kat = Object.fromEntries((await db.kategori.findMany()).map((k) => [k.slug, k.id]));

  const hash = await bcrypt.hash("demo1234", 10);
  await db.user.create({ data: { nama: "Admin SDM Nusantara", email: "admin@sdmnusantara.id", passwordHash: hash, role: "ADMIN", telepon: "081100000001" } });

  const peny = [];
  for (const [i, p] of PENY.entries()) {
    const u = await db.user.create({ data: { nama: p.owner, email: p.email, passwordHash: hash, role: "PENYELENGGARA", telepon: `08120000${String(i).padStart(4, "0")}`, provinsiId: p.prov } });
    peny.push(await db.penyelenggara.create({
      data: {
        ownerId: u.id, nama: p.nama, slug: slugify(p.nama), jenis: p.jenis, kota: p.kota, provinsiId: p.prov, nib: "91200" + acak(8, "0123456789"),
        deskripsi: `${p.nama} menyelenggarakan pelatihan dan seminar pengembangan SDM di ${p.kota} dan secara daring untuk peserta dari seluruh Indonesia. (Data contoh)`,
        dokumen: JSON.stringify(["NIB", "Akta pendirian", "Contoh sertifikat"]),
        statusVerifikasi: p.menunggu ? "MENUNGGU" : "TERVERIFIKASI", tier: i % 3 === 0 ? "PRO" : "GRATIS",
      },
    }));
  }

  const pesertaUsers = [];
  for (const [i, n] of PESERTA.entries()) {
    const email = i === 0 ? "peserta@sdmnusantara.id" : `${slugify(n).replace(/-/g, ".")}@contoh.id`;
    pesertaUsers.push(await db.user.create({
      data: { nama: n, email, passwordHash: hash, role: "PESERTA", telepon: `0813${acak(8, "0123456789")}`, provinsiId: pilih(PROVINSI).id, instansi: pilih(INSTANSI), jabatan: pilih(JABATAN), minat: JSON.stringify([pilih(KATEGORI).slug, pilih(KATEGORI).slug]) },
    }));
  }

  const semua: Ev[] = [...EVENTS];
  TAMBAHAN.forEach((t, i) => {
    const prov = t[4] ? PROVINSI.find((p) => p.id === t[4])! : null;
    const zona = prov?.zona ?? "WIB";
    semua.push({ judul: t[0], jenis: t[1], kat: t[2], format: t[3], prov: prov?.id ?? null, kota: t[5] || null, alamat: t[6] || null, hari: 18 + i * 4, jam: [t[1] === "WEBINAR" ? 19 : 9, t[1] === "WEBINAR" ? 21 : 16], zona, peny: i % 8, jp: t[1] === "WEBINAR" ? 2 : t[1] === "SEMINAR" ? 4 : 8, tingkat: pilih(["DASAR", "MENENGAH", "LANJUT"]), tiket: [[t[7] === 0 ? "Gratis" : "Reguler", t[7], t[8]]], desk: `${t[0]}: materi praktis yang langsung bisa diterapkan di organisasi Anda, disertai studi kasus dari berbagai daerah di Indonesia. (Data contoh)`, agenda: ["Pembukaan dan konteks", "Materi inti dan studi kasus", "Diskusi dan tanya jawab"], spk: [[pilih(["Dr. Arini Kusuma", "Teguh Santoso", "Maria Lumban Gaol", "I Gede Wirawan", "Fransiska Mote"]), "Praktisi dan pengajar SDM"]], semuaLunas: t[1] === "WEBINAR" });
  });
  // Satu acara menunggu review dari penyelenggara yang belum terverifikasi, satu draf.
  semua.push({ judul: "Persiapan Kerja bagi Lulusan Baru di Tanah Papua", jenis: "SEMINAR", kat: "rekrutmen-talenta", format: "LURING", prov: 94, kota: "Jayapura", alamat: "Auditorium Kampus, Abepura", hari: 70, jam: [9, 13], zona: "WIT", peny: 8, jp: 4, tingkat: "DASAR", tiket: [["Gratis", 0, 300]], desk: "Membekali lulusan baru dengan keterampilan melamar kerja, menyusun CV, dan wawancara. (Data contoh)", agenda: ["Memetakan peluang kerja", "CV dan surat lamaran", "Simulasi wawancara"], spk: [["Yosua Wenda", "Kepala Pusat Karier"]] });

  const acaraIds: { id: string; ev: Ev; tiket: { id: string; harga: number; kuota: number }[]; mulai: Date }[] = [];
  for (const [i, e] of semua.entries()) {
    const mulai = hari(e.hari, e.jam[0], e.zona);
    const selesai = hari(e.hari + (e.durasiHari ?? 0), e.jam[1], e.zona);
    const status = e.peny === 8 ? "MENUNGGU_REVIEW" : e.hari < 0 ? "SELESAI" : "TERBIT";
    const a = await db.acara.create({
      data: {
        penyelenggaraId: peny[e.peny]!.id, judul: e.judul, slug: slugify(e.judul) + "-" + acak(4, "abcdefghjkmnpqrstuvwxyz23456789"), jenis: e.jenis, kategoriId: kat[e.kat]!,
        format: e.format, deskripsi: e.desk, agenda: JSON.stringify(e.agenda), mulai, selesai, zonaWaktu: e.zona, provinsiId: e.prov, kota: e.kota, alamat: e.alamat,
        lat: e.lat, lng: e.lng, linkDaring: e.format !== "LURING" ? "https://zoom.us/j/contoh" : null, tingkat: e.tingkat, jamPelajaran: e.jp,
        sertifikatSemuaLunas: !!e.semuaLunas, status, danaDicairkan: e.hari < -5 && e.peny !== 0,
        createdAt: new Date(NOW.getTime() - (40 - i) * 864e5),
        pembicara: { create: e.spk.map(([nama, jabatan], urutan) => ({ nama, jabatan, urutan })) },
        jenisTiket: { create: e.tiket.map(([nama, harga, kuota]) => ({ nama, harga, kuota, akhirJual: nama === "Early Bird" ? new Date(mulai.getTime() - 14 * 864e5) : null })) },
      },
      include: { jenisTiket: true },
    });
    acaraIds.push({ id: a.id, ev: e, tiket: a.jenisTiket, mulai });
  }
  await db.kodePromo.createMany({
    data: acaraIds.filter((a) => a.tiket.some((t) => t.harga > 0) && a.ev.hari > 0).map((a) => ({ acaraId: a.id, kode: "SDMHEBAT", tipe: "PERSEN", nilai: 10, kuota: 100, berlakuHingga: a.mulai })),
  });

  // Pendaftaran contoh
  let urutSert = 0;
  let nReg = 0;
  for (const a of acaraIds) {
    if (a.ev.peny === 8) continue;
    const jumlahPeserta = a.ev.hari < 0 ? 12 : Math.floor(rand() * 9) + 2;
    const dipakai = new Set<string>();
    for (let k = 0; k < jumlahPeserta; k++) {
      const u = k === 0 && a.ev.hari < 0 ? pesertaUsers[0]! : pilih(pesertaUsers);
      if (dipakai.has(u.id)) continue;
      dipakai.add(u.id);
      const t = pilih(a.tiket);
      const lewat = a.ev.hari < 0;
      const r = rand();
      const status = lewat ? "LUNAS" : r < 0.72 ? "LUNAS" : r < 0.84 ? "MENUNGGU_BAYAR" : r < 0.93 ? "KEDALUWARSA" : "DIBATALKAN";
      const dibuat = new Date(Math.min(NOW.getTime() - 3600e3, a.mulai.getTime() - (5 + Math.floor(rand() * 20)) * 864e5));
      const p = await db.pendaftaran.create({
        data: {
          kode: `SDM-${dibuat.getUTCFullYear()}-${String(dibuat.getUTCMonth() + 1).padStart(2, "0")}-${acak(5, "0123456789")}`,
          acaraId: a.id, pesertaId: u.id, jenisTiketId: t.id, jumlah: 1, namaSertifikat: u.nama, email: u.email, whatsapp: u.telepon ?? "081300000000",
          instansi: u.instansi ?? "-", jabatan: u.jabatan, subtotal: t.harga, total: t.harga, status, createdAt: dibuat,
          batasBayar: t.harga > 0 ? new Date(status === "MENUNGGU_BAYAR" ? NOW.getTime() + (2 + rand() * 20) * 3600e3 : dibuat.getTime() + 864e5) : null,
          pembayaran: { create: { metode: t.harga === 0 ? "GRATIS" : pilih(["VA_BCA", "VA_MANDIRI", "QRIS", "GOPAY"]), nomorBayar: "3901" + acak(12, "0123456789"), jumlah: t.harga, status: status === "LUNAS" ? "BERHASIL" : status === "MENUNGGU_BAYAR" ? "MENUNGGU" : "GAGAL", dibayarPada: status === "LUNAS" ? dibuat : null } },
        },
      });
      nReg++;
      if (["LUNAS", "MENUNGGU_BAYAR"].includes(status)) await db.jenisTiket.update({ where: { id: t.id }, data: { terjual: { increment: 1 } } });
      if (status !== "LUNAS") continue;
      const hadir = lewat && rand() < 0.85;
      const tk = await db.tiket.create({ data: { kode: "TKT-" + acak(6), pendaftaranId: p.id, namaPemegang: u.nama, checkInPada: hadir ? a.mulai : null } });
      if (lewat && (hadir || a.ev.semuaLunas)) {
        urutSert++;
        const tahun = a.mulai.getUTCFullYear();
        const nomor = `CERT/SDM/${tahun}/${String(urutSert).padStart(5, "0")}`;
        const pn = PENY[a.ev.peny]!.nama;
        await db.sertifikat.create({
          data: { tiketId: tk.id, nomor, nama: u.nama, judulAcara: a.ev.judul, penyelenggara: pn, tanggalAcara: a.mulai, jamPelajaran: a.ev.jp, diterbitkanPada: new Date(a.mulai.getTime() + 864e5), hash: createHash("sha256").update([nomor, u.nama, a.ev.judul, a.mulai.toISOString()].join("|")).digest("hex") },
        });
      }
      if (lewat && hadir && rand() < 0.6)
        await db.ulasan.create({ data: { acaraId: a.id, pesertaId: u.id, rating: pilih([4, 5, 5, 4, 3, 5]), komentar: pilih(["Materinya sangat aplikatif, langsung saya pakai di kantor.", "Pembicara menguasai materi dan sabar menjawab pertanyaan.", "Bagus, hanya waktunya terasa kurang panjang.", "Studi kasusnya relevan dengan kondisi perusahaan di daerah.", "Terstruktur dan mudah diikuti."]) } });
    }
  }

  // Saldo penyelenggara dihitung dari pendaftaran lunas
  for (const p of peny) {
    const regs = await db.pendaftaran.findMany({ where: { status: "LUNAS", acara: { penyelenggaraId: p.id } }, include: { acara: true } });
    let tertahan = 0, tersedia = 0;
    for (const r of regs) {
      if (r.acara.danaDicairkan) tersedia += Math.round(r.total * 0.95);
      else tertahan += r.total;
    }
    await db.penyelenggara.update({ where: { id: p.id }, data: { saldoTertahan: tertahan, saldoTersedia: tersedia } });
  }

  // Notifikasi contoh
  const demo = pesertaUsers[0]!;
  await db.notifikasi.createMany({
    data: [
      { userId: demo.id, tingkat: "PELUANG", judul: "Early bird segera berakhir", konteks: "Harga Early Bird People Analytics dengan Excel dan Power BI berakhir dalam 2 hari.", aksiLabel: "Lihat acara", aksiUrl: "/acara?kategori=digital-data", createdAt: new Date(NOW.getTime() - 2 * 3600e3) },
      { userId: demo.id, tingkat: "INFO", judul: "Sertifikat terbit", konteks: "Sertifikat Workshop Wawancara Kerja yang Efektif siap diunduh.", aksiLabel: "Lihat sertifikat", aksiUrl: "/akun/sertifikat", createdAt: new Date(NOW.getTime() - 26 * 3600e3) },
    ],
  });
  const ownerAkademi = await db.penyelenggara.findFirst({ where: { nama: PENY[0]!.nama } });
  if (ownerAkademi)
    await db.notifikasi.create({ data: { userId: ownerAkademi.ownerId, tingkat: "TINDAKAN", judul: "Terbitkan sertifikat", konteks: "Peserta Workshop Wawancara Kerja yang Efektif yang hadir sudah menunggu sertifikat.", aksiLabel: "Buka sertifikat", aksiUrl: "/penyelenggara-panel/sertifikat" } });
  const admin = await db.user.findUnique({ where: { email: "admin@sdmnusantara.id" } });
  if (admin)
    await db.notifikasi.create({ data: { userId: admin.id, tingkat: "TINDAKAN", judul: "Penyelenggara baru menunggu verifikasi", konteks: "Pusat Karier Kampus Timur mengirim dokumen untuk diverifikasi.", aksiLabel: "Tinjau", aksiUrl: "/admin/penyelenggara" } });

  // Laporan contoh
  await db.laporan.create({ data: { pelaporId: pesertaUsers[3]!.id, acaraId: acaraIds[16]!.id, alasan: "Lokasi di poster berbeda dengan yang tertulis di halaman." } });

  console.log(`Selesai: ${semua.length} acara, ${PENY.length} penyelenggara, ${pesertaUsers.length} peserta, ${nReg} pendaftaran, ${urutSert} sertifikat.`);
  console.log("Akun demo (password demo1234): peserta@sdmnusantara.id, penyelenggara@sdmnusantara.id, admin@sdmnusantara.id");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
