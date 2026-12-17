import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibPenyelenggara } from "@/lib/sesi";
import { Flash, PageHead } from "@/components/ui";
import { FormAcara } from "@/components/form-acara";
import { simpanAcara } from "@/app/actions/penyelenggara";
import { awalForm } from "@/lib/acara-form";

export default async function UbahAcara({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> }) {
  const { peny } = await wajibPenyelenggara();
  const a = await db.acara.findUnique({ where: { id: (await params).id }, include: { jenisTiket: { orderBy: { id: "asc" } }, pembicara: true } });
  if (!a || a.penyelenggaraId !== peny.id) notFound();
  const [kategori, provinsi] = await Promise.all([db.kategori.findMany({ orderBy: { id: "asc" } }), db.provinsi.findMany({ orderBy: { nama: "asc" } })]);
  return (
    <div>
      <PageHead title="Ubah acara" desc={a.judul} />
      <Flash pesan={(await searchParams).pesan} />
      <FormAcara aksi={simpanAcara.bind(null, a.id)} awal={awalForm(a)} kategori={kategori} provinsi={provinsi} terbit={a.status === "TERBIT"} />
    </div>
  );
}
