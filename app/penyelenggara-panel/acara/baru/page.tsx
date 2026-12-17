import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { PageHead } from "@/components/ui";
import { FormAcara } from "@/components/form-acara";
import { simpanAcara } from "@/app/actions/penyelenggara";

export default async function AcaraBaru() {
  await wajibPenyelenggara();
  const [kategori, provinsi] = await Promise.all([db.kategori.findMany({ orderBy: { id: "asc" } }), db.provinsi.findMany({ orderBy: { nama: "asc" } })]);
  return (
    <div>
      <PageHead title="Buat acara" desc="Isi tiga bagian di bawah. Anda bisa menyimpan draf dulu." />
      <FormAcara aksi={simpanAcara.bind(null, null)} kategori={kategori} provinsi={provinsi} terbit={false} />
    </div>
  );
}
