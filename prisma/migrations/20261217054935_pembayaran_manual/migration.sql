-- AlterTable
ALTER TABLE "Pendaftaran" ADD COLUMN     "klaimBayarPada" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Penyelenggara" ADD COLUMN     "atasNama" TEXT,
ADD COLUMN     "bank" TEXT,
ADD COLUMN     "noRekening" TEXT;
