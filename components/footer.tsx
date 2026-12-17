import Link from "next/link";
import { MODE_BAYAR, MODE_DEMO } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-16 bg-dark text-slate-400">
      <div className="wrap grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="font-heading text-lg font-extrabold text-white">SDM Nusantara</div>
          <p className="mt-2 text-sm">Platform informasi dan pendaftaran pelatihan, seminar, dan workshop SDM se-Indonesia.</p>
        </div>
        <div className="grid content-start gap-1 text-sm">
          <div className="font-semibold text-white">Peserta</div>
          <Link href="/acara" className="hover:text-white">Jelajahi acara</Link>
          <Link href="/akun/tiket" className="hover:text-white">Tiket saya</Link>
          <Link href="/verifikasi" className="hover:text-white">Cek keaslian sertifikat</Link>
        </div>
        <div className="grid content-start gap-1 text-sm">
          <div className="font-semibold text-white">Penyelenggara</div>
          <Link href="/daftar?peran=penyelenggara" className="hover:text-white">Daftar sebagai penyelenggara</Link>
          <Link href="/#harga" className="hover:text-white">Harga</Link>
          <Link href="/#kontak" className="hover:text-white">Hubungi kami</Link>
        </div>
        <div className="text-sm">
          <div className="font-semibold text-white">Bantuan</div>
          <p className="mt-1">Pertanyaan seputar acara dijawab langsung oleh penyelenggaranya. Untuk kendala platform, gunakan formulir <Link href="/#kontak" className="underline">Hubungi kami</Link>.</p>
          {(MODE_DEMO || MODE_BAYAR === "simulasi") && <p className="mt-2 text-xs text-orange-300">Mode uji coba: pembayaran disimulasikan{MODE_DEMO ? " dan data acara adalah data contoh" : ""}.</p>}
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs">© {new Date().getFullYear()} SDM Nusantara</div>
    </footer>
  );
}
