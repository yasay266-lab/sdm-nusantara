-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'PESERTA',
    "telepon" TEXT,
    "provinsiId" INTEGER,
    "instansi" TEXT,
    "jabatan" TEXT,
    "minat" TEXT NOT NULL DEFAULT '[]',
    "notifEmail" BOOLEAN NOT NULL DEFAULT true,
    "notifWa" BOOLEAN NOT NULL DEFAULT true,
    "jamTenangMulai" INTEGER,
    "jamTenangSelesai" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penyelenggara" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL DEFAULT '',
    "kota" TEXT NOT NULL DEFAULT '',
    "provinsiId" INTEGER,
    "nib" TEXT,
    "dokumen" TEXT NOT NULL DEFAULT '[]',
    "statusVerifikasi" TEXT NOT NULL DEFAULT 'MENUNGGU',
    "alasanPenolakan" TEXT,
    "tier" TEXT NOT NULL DEFAULT 'GRATIS',
    "saldoTertahan" INTEGER NOT NULL DEFAULT 0,
    "saldoTersedia" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Penyelenggara_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Provinsi" (
    "id" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "zona" TEXT NOT NULL,

    CONSTRAINT "Provinsi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kategori" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "warna" TEXT NOT NULL,

    CONSTRAINT "Kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Acara" (
    "id" TEXT NOT NULL,
    "penyelenggaraId" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "kategoriId" INTEGER NOT NULL,
    "format" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "agenda" TEXT NOT NULL DEFAULT '[]',
    "mulai" TIMESTAMP(3) NOT NULL,
    "selesai" TIMESTAMP(3) NOT NULL,
    "zonaWaktu" TEXT NOT NULL,
    "provinsiId" INTEGER,
    "kota" TEXT,
    "alamat" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "linkDaring" TEXT,
    "tingkat" TEXT NOT NULL DEFAULT 'DASAR',
    "adaSertifikat" BOOLEAN NOT NULL DEFAULT true,
    "sertifikatSemuaLunas" BOOLEAN NOT NULL DEFAULT false,
    "jamPelajaran" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAF',
    "alasanPenolakan" TEXT,
    "tersembunyi" BOOLEAN NOT NULL DEFAULT false,
    "danaDicairkan" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Acara_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pembicara" (
    "id" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jabatan" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Pembicara_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JenisTiket" (
    "id" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "harga" INTEGER NOT NULL,
    "kuota" INTEGER NOT NULL,
    "terjual" INTEGER NOT NULL DEFAULT 0,
    "akhirJual" TIMESTAMP(3),

    CONSTRAINT "JenisTiket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KodePromo" (
    "id" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "nilai" INTEGER NOT NULL,
    "kuota" INTEGER NOT NULL,
    "terpakai" INTEGER NOT NULL DEFAULT 0,
    "berlakuHingga" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KodePromo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pendaftaran" (
    "id" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,
    "pesertaId" TEXT NOT NULL,
    "jenisTiketId" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "namaSertifikat" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "instansi" TEXT NOT NULL,
    "jabatan" TEXT,
    "kodePromo" TEXT,
    "subtotal" INTEGER NOT NULL,
    "diskon" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'MENUNGGU_BAYAR',
    "refund" INTEGER NOT NULL DEFAULT 0,
    "batasBayar" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pendaftaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pembayaran" (
    "id" TEXT NOT NULL,
    "pendaftaranId" TEXT NOT NULL,
    "metode" TEXT NOT NULL,
    "nomorBayar" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'MENUNGGU',
    "dibayarPada" TIMESTAMP(3),

    CONSTRAINT "Pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tiket" (
    "id" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "pendaftaranId" TEXT NOT NULL,
    "namaPemegang" TEXT NOT NULL,
    "checkInPada" TIMESTAMP(3),
    "checkInOlehId" TEXT,

    CONSTRAINT "Tiket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sertifikat" (
    "id" TEXT NOT NULL,
    "tiketId" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "judulAcara" TEXT NOT NULL,
    "penyelenggara" TEXT NOT NULL,
    "tanggalAcara" TIMESTAMP(3) NOT NULL,
    "jamPelajaran" INTEGER NOT NULL,
    "hash" TEXT NOT NULL,
    "diterbitkanPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sertifikat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ulasan" (
    "id" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,
    "pesertaId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "komentar" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ulasan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorit" (
    "pesertaId" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,

    CONSTRAINT "Favorit_pkey" PRIMARY KEY ("pesertaId","acaraId")
);

-- CreateTable
CREATE TABLE "Laporan" (
    "id" TEXT NOT NULL,
    "pelaporId" TEXT NOT NULL,
    "acaraId" TEXT NOT NULL,
    "alasan" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BARU',
    "keputusan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Laporan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DaftarTunggu" (
    "id" TEXT NOT NULL,
    "jenisTiketId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'MENUNGGU',
    "ditawariPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DaftarTunggu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notifikasi" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tingkat" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "konteks" TEXT NOT NULL,
    "aksiLabel" TEXT,
    "aksiUrl" TEXT,
    "kunci" TEXT,
    "dibaca" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutboxPesan" (
    "id" TEXT NOT NULL,
    "kanal" TEXT NOT NULL,
    "tujuan" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'TERKIRIM',
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OutboxPesan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pencairan" (
    "id" TEXT NOT NULL,
    "penyelenggaraId" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DIPROSES',
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pencairan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kontak" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "lembaga" TEXT NOT NULL,
    "pesan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kontak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "aksi" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '{}',
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pengaturan" (
    "kunci" TEXT NOT NULL,
    "nilai" TEXT NOT NULL,

    CONSTRAINT "Pengaturan_pkey" PRIMARY KEY ("kunci")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Penyelenggara_ownerId_key" ON "Penyelenggara"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Penyelenggara_slug_key" ON "Penyelenggara"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Provinsi_nama_key" ON "Provinsi"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Provinsi_slug_key" ON "Provinsi"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Kategori_nama_key" ON "Kategori"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Kategori_slug_key" ON "Kategori"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Acara_slug_key" ON "Acara"("slug");

-- CreateIndex
CREATE INDEX "Acara_status_mulai_idx" ON "Acara"("status", "mulai");

-- CreateIndex
CREATE UNIQUE INDEX "KodePromo_acaraId_kode_key" ON "KodePromo"("acaraId", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "Pendaftaran_kode_key" ON "Pendaftaran"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Pembayaran_pendaftaranId_key" ON "Pembayaran"("pendaftaranId");

-- CreateIndex
CREATE UNIQUE INDEX "Tiket_kode_key" ON "Tiket"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Sertifikat_tiketId_key" ON "Sertifikat"("tiketId");

-- CreateIndex
CREATE UNIQUE INDEX "Sertifikat_nomor_key" ON "Sertifikat"("nomor");

-- CreateIndex
CREATE UNIQUE INDEX "Ulasan_acaraId_pesertaId_key" ON "Ulasan"("acaraId", "pesertaId");

-- CreateIndex
CREATE UNIQUE INDEX "Laporan_pelaporId_acaraId_key" ON "Laporan"("pelaporId", "acaraId");

-- CreateIndex
CREATE UNIQUE INDEX "DaftarTunggu_jenisTiketId_userId_key" ON "DaftarTunggu"("jenisTiketId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Notifikasi_userId_kunci_key" ON "Notifikasi"("userId", "kunci");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_provinsiId_fkey" FOREIGN KEY ("provinsiId") REFERENCES "Provinsi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penyelenggara" ADD CONSTRAINT "Penyelenggara_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penyelenggara" ADD CONSTRAINT "Penyelenggara_provinsiId_fkey" FOREIGN KEY ("provinsiId") REFERENCES "Provinsi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Acara" ADD CONSTRAINT "Acara_penyelenggaraId_fkey" FOREIGN KEY ("penyelenggaraId") REFERENCES "Penyelenggara"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Acara" ADD CONSTRAINT "Acara_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "Kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Acara" ADD CONSTRAINT "Acara_provinsiId_fkey" FOREIGN KEY ("provinsiId") REFERENCES "Provinsi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pembicara" ADD CONSTRAINT "Pembicara_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JenisTiket" ADD CONSTRAINT "JenisTiket_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KodePromo" ADD CONSTRAINT "KodePromo_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_pesertaId_fkey" FOREIGN KEY ("pesertaId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_jenisTiketId_fkey" FOREIGN KEY ("jenisTiketId") REFERENCES "JenisTiket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pembayaran" ADD CONSTRAINT "Pembayaran_pendaftaranId_fkey" FOREIGN KEY ("pendaftaranId") REFERENCES "Pendaftaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tiket" ADD CONSTRAINT "Tiket_pendaftaranId_fkey" FOREIGN KEY ("pendaftaranId") REFERENCES "Pendaftaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tiket" ADD CONSTRAINT "Tiket_checkInOlehId_fkey" FOREIGN KEY ("checkInOlehId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sertifikat" ADD CONSTRAINT "Sertifikat_tiketId_fkey" FOREIGN KEY ("tiketId") REFERENCES "Tiket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ulasan" ADD CONSTRAINT "Ulasan_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ulasan" ADD CONSTRAINT "Ulasan_pesertaId_fkey" FOREIGN KEY ("pesertaId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorit" ADD CONSTRAINT "Favorit_pesertaId_fkey" FOREIGN KEY ("pesertaId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorit" ADD CONSTRAINT "Favorit_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laporan" ADD CONSTRAINT "Laporan_pelaporId_fkey" FOREIGN KEY ("pelaporId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laporan" ADD CONSTRAINT "Laporan_acaraId_fkey" FOREIGN KEY ("acaraId") REFERENCES "Acara"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DaftarTunggu" ADD CONSTRAINT "DaftarTunggu_jenisTiketId_fkey" FOREIGN KEY ("jenisTiketId") REFERENCES "JenisTiket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DaftarTunggu" ADD CONSTRAINT "DaftarTunggu_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifikasi" ADD CONSTRAINT "Notifikasi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pencairan" ADD CONSTRAINT "Pencairan_penyelenggaraId_fkey" FOREIGN KEY ("penyelenggaraId") REFERENCES "Penyelenggara"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
