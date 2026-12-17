import { wajibMasuk } from "@/lib/sesi";
import { HalamanNotifikasi } from "@/components/halaman-notifikasi";

export default async function Notif() {
  const u = await wajibMasuk(["PENYELENGGARA"]);
  return <HalamanNotifikasi u={u} />;
}
