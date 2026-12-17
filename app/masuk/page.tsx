import Link from "next/link";
import type { Metadata } from "next";
import { FormMasuk } from "@/components/form-auth";
import { MODE_DEMO } from "@/lib/constants";

export const metadata: Metadata = { title: "Masuk" };

export default async function Masuk({ searchParams }: { searchParams: Promise<{ lanjut?: string; callbackUrl?: string }> }) {
  const sp = await searchParams;
  let lanjut = sp.lanjut;
  if (!lanjut && sp.callbackUrl) {
    try { lanjut = new URL(sp.callbackUrl, "http://x").pathname; } catch { lanjut = undefined; }
  }
  return (
    <div className="wrap grid max-w-lg gap-6 py-12">
      <div>
        <h1 className="text-3xl font-extrabold">Masuk</h1>
        <p className="mt-1 text-body">Belum punya akun? <Link href={`/daftar${lanjut ? `?lanjut=${encodeURIComponent(lanjut)}` : ""}`} className="font-semibold text-primary">Daftar gratis</Link></p>
      </div>
      <div className="card p-6"><FormMasuk lanjut={lanjut} demo={MODE_DEMO} /></div>
    </div>
  );
}
