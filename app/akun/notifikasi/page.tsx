import { wajibMasuk } from "@/lib/sesi";
import { HalamanNotifikasi } from "@/components/halaman-notifikasi";

export default async function Notifikasi() {
  const u = await wajibMasuk();
  return <HalamanNotifikasi u={u} minatPeserta />;
}
