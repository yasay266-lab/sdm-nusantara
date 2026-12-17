import Link from "next/link";
import { SideNav } from "@/components/side-nav";
import { wajibPenyelenggara } from "@/lib/sesi";
import { label } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { peny } = await wajibPenyelenggara();
  return (
    <div className="panel-dark min-h-[calc(100vh-64px)]">
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="mb-3 hidden lg:block"><div className="font-heading font-bold text-white">{peny.nama}</div><div className="text-xs text-slate-400">{label(peny.statusVerifikasi)}</div></div>
          <SideNav dark items={[["/penyelenggara-panel", "Ikhtisar"], ["/penyelenggara-panel/acara", "Acara Saya"], ["/penyelenggara-panel/pendaftar", "Pendaftar"], ["/penyelenggara-panel/checkin", "Check-in"], ["/penyelenggara-panel/sertifikat", "Sertifikat"], ["/penyelenggara-panel/keuangan", "Keuangan"], ["/penyelenggara-panel/profil", "Profil & Rekening"], ["/penyelenggara-panel/notifikasi", "Notifikasi"]]} />
        </aside>
        <div className="min-w-0">
          {peny.statusVerifikasi !== "TERVERIFIKASI" && (
            <div className="mb-5 rounded-card border border-accent bg-orange-950/40 p-4 text-sm text-orange-200">
              {peny.statusVerifikasi === "DITOLAK" ? <>Verifikasi lembaga ditolak: {peny.alasanPenolakan ?? "-"}. Perbarui data di <Link href="/penyelenggara-panel/profil" className="underline">Profil</Link> lalu hubungi admin.</> : <>Lembaga Anda sedang diverifikasi admin. Anda tetap bisa menyiapkan acara; acara akan tampil di katalog setelah lembaga terverifikasi.</>}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
