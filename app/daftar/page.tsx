import Link from "next/link";
import type { Metadata } from "next";
import { FormDaftar } from "@/components/form-auth";

export const metadata: Metadata = { title: "Daftar" };

export default async function Daftar({ searchParams }: { searchParams: Promise<{ peran?: string; lanjut?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="wrap grid max-w-xl gap-6 py-12">
      <div>
        <h1 className="text-3xl font-extrabold">Buat akun</h1>
        <p className="mt-1 text-body">Sudah punya akun? <Link href="/masuk" className="font-semibold text-primary">Masuk</Link></p>
      </div>
      <div className="card p-6"><FormDaftar peranAwal={sp.peran === "penyelenggara" ? "PENYELENGGARA" : "PESERTA"} lanjut={sp.lanjut} /></div>
    </div>
  );
}
