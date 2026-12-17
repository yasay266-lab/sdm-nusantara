import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { BERANDA_ROLE } from "@/auth.config";
import { NotifBell } from "@/components/notif-bell";
import { keluar } from "@/app/actions/auth";

export async function Navbar() {
  const s = await auth();
  const user = s?.user;
  const notif = user
    ? await db.notifikasi.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 15 })
    : [];
  return (
    <header className="sticky top-0 z-30 bg-dark/95 text-white backdrop-blur">
      <div className="wrap flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 py-2">
        <Link href="/" className="flex items-center gap-2 font-heading text-lg font-extrabold">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-sm">SN</span>
          SDM Nusantara
        </Link>
        <nav aria-label="Utama" className="order-3 flex w-full gap-1 overflow-x-auto text-sm sm:order-none sm:w-auto sm:flex-1">
          <Link href="/acara" className="rounded-lg px-3 py-2 text-slate-300 hover:bg-dark-2 hover:text-white">Jelajahi Acara</Link>
          <Link href="/acara?jenis=WEBINAR" className="rounded-lg px-3 py-2 text-slate-300 hover:bg-dark-2 hover:text-white">Webinar</Link>
          <Link href="/verifikasi" className="whitespace-nowrap rounded-lg px-3 py-2 text-slate-300 hover:bg-dark-2 hover:text-white">Cek Sertifikat</Link>
          <Link href="/#penyelenggara" className="whitespace-nowrap rounded-lg px-3 py-2 text-slate-300 hover:bg-dark-2 hover:text-white">Untuk Penyelenggara</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <NotifBell
                items={notif.map((n) => ({ id: n.id, tingkat: n.tingkat, judul: n.judul, konteks: n.konteks, aksiLabel: n.aksiLabel, aksiUrl: n.aksiUrl, dibaca: n.dibaca, createdAt: n.createdAt.toISOString() }))}
                semuaUrl={user.role === "PESERTA" ? "/akun/notifikasi" : user.role === "ADMIN" ? "/admin/notifikasi" : "/penyelenggara-panel/notifikasi"}
              />
              <Link href={BERANDA_ROLE[user.role] ?? "/"} className="btn-ghost min-h-[40px] text-slate-200 hover:bg-dark-2 hover:text-white">
                {user.role === "PESERTA" ? "Akun Saya" : user.role === "ADMIN" ? "Admin" : "Panel"}
              </Link>
              <form action={keluar}><button className="btn-ghost min-h-[40px] text-slate-300 hover:bg-dark-2 hover:text-white">Keluar</button></form>
            </>
          ) : (
            <>
              <Link href="/masuk" className="btn-ghost min-h-[40px] text-slate-200 hover:bg-dark-2 hover:text-white">Masuk</Link>
              <Link href="/daftar" className="btn min-h-[40px] border border-accent text-accent hover:bg-accent hover:text-white">Daftar</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
