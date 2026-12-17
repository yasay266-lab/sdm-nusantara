// 38 provinsi Indonesia (kode BPS) beserta zona waktunya.
export const PROVINSI: { id: number; nama: string; zona: "WIB" | "WITA" | "WIT" }[] = [
  { id: 11, nama: "Aceh", zona: "WIB" }, { id: 12, nama: "Sumatera Utara", zona: "WIB" }, { id: 13, nama: "Sumatera Barat", zona: "WIB" },
  { id: 14, nama: "Riau", zona: "WIB" }, { id: 15, nama: "Jambi", zona: "WIB" }, { id: 16, nama: "Sumatera Selatan", zona: "WIB" },
  { id: 17, nama: "Bengkulu", zona: "WIB" }, { id: 18, nama: "Lampung", zona: "WIB" }, { id: 19, nama: "Kepulauan Bangka Belitung", zona: "WIB" },
  { id: 21, nama: "Kepulauan Riau", zona: "WIB" }, { id: 31, nama: "DKI Jakarta", zona: "WIB" }, { id: 32, nama: "Jawa Barat", zona: "WIB" },
  { id: 33, nama: "Jawa Tengah", zona: "WIB" }, { id: 34, nama: "DI Yogyakarta", zona: "WIB" }, { id: 35, nama: "Jawa Timur", zona: "WIB" },
  { id: 36, nama: "Banten", zona: "WIB" }, { id: 51, nama: "Bali", zona: "WITA" }, { id: 52, nama: "Nusa Tenggara Barat", zona: "WITA" },
  { id: 53, nama: "Nusa Tenggara Timur", zona: "WITA" }, { id: 61, nama: "Kalimantan Barat", zona: "WIB" }, { id: 62, nama: "Kalimantan Tengah", zona: "WIB" },
  { id: 63, nama: "Kalimantan Selatan", zona: "WITA" }, { id: 64, nama: "Kalimantan Timur", zona: "WITA" }, { id: 65, nama: "Kalimantan Utara", zona: "WITA" },
  { id: 71, nama: "Sulawesi Utara", zona: "WITA" }, { id: 72, nama: "Sulawesi Tengah", zona: "WITA" }, { id: 73, nama: "Sulawesi Selatan", zona: "WITA" },
  { id: 74, nama: "Sulawesi Tenggara", zona: "WITA" }, { id: 75, nama: "Gorontalo", zona: "WITA" }, { id: 76, nama: "Sulawesi Barat", zona: "WITA" },
  { id: 81, nama: "Maluku", zona: "WIT" }, { id: 82, nama: "Maluku Utara", zona: "WIT" }, { id: 91, nama: "Papua Barat", zona: "WIT" },
  { id: 92, nama: "Papua Barat Daya", zona: "WIT" }, { id: 94, nama: "Papua", zona: "WIT" }, { id: 95, nama: "Papua Selatan", zona: "WIT" },
  { id: 96, nama: "Papua Tengah", zona: "WIT" }, { id: 97, nama: "Papua Pegunungan", zona: "WIT" },
];

export const KATEGORI = [
  { nama: "Kepemimpinan", slug: "kepemimpinan", warna: "#1d4ed8" },
  { nama: "Rekrutmen & Talenta", slug: "rekrutmen-talenta", warna: "#0f766e" },
  { nama: "K3", slug: "k3", warna: "#b45309" },
  { nama: "Digital & Data", slug: "digital-data", warna: "#7c3aed" },
  { nama: "Keuangan & Payroll", slug: "keuangan-payroll", warna: "#be123c" },
  { nama: "Pelayanan Publik", slug: "pelayanan-publik", warna: "#0369a1" },
  { nama: "Soft Skill", slug: "soft-skill", warna: "#15803d" },
  { nama: "Sertifikasi BNSP", slug: "sertifikasi-bnsp", warna: "#c2410c" },
  { nama: "Hukum Ketenagakerjaan", slug: "hukum-ketenagakerjaan", warna: "#4338ca" },
  { nama: "Pengembangan Organisasi", slug: "pengembangan-organisasi", warna: "#0e7490" },
];
