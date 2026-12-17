import { SideNav } from "@/components/side-nav";
import { wajibMasuk } from "@/lib/sesi";

export default async function AkunLayout({ children }: { children: React.ReactNode }) {
  await wajibMasuk();
  return (
    <div className="wrap grid gap-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <SideNav items={[["/akun", "Beranda"], ["/akun/tiket", "Tiket Saya"], ["/akun/sertifikat", "Sertifikat"], ["/akun/favorit", "Favorit"], ["/akun/notifikasi", "Notifikasi & Pengaturan"]]} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
