"use client";

import { useActionState, useState } from "react";
import { daftarAcara } from "@/app/actions/publik";

type T = { id: string; nama: string; harga: number; sisa: number };
const rp = (n: number) => (n === 0 ? "Gratis" : "Rp " + n.toLocaleString("id-ID"));

export function FormDaftarAcara({ acaraId, tiket, awal, user }: { acaraId: string; tiket: T[]; awal: string; user: { nama: string; email: string; telepon: string; instansi: string; jabatan: string } }) {
  const [state, action, pending] = useActionState(daftarAcara, undefined);
  const [pilih, setPilih] = useState(awal);
  const [jumlah, setJumlah] = useState(1);
  const t = tiket.find((x) => x.id === pilih)!;
  const maks = Math.min(10, t.sisa);
  return (
    <form action={action} className="grid gap-6">
      <input type="hidden" name="acaraId" value={acaraId} />
      {state?.galat && <p role="alert" className="rounded-btn border border-danger bg-danger-soft px-4 py-3 text-sm text-danger">{state.galat}</p>}
      <fieldset className="card grid gap-3 p-5">
        <legend className="sr-only">Pilih tiket</legend>
        <h2 className="text-lg font-bold">Pilih tiket</h2>
        {tiket.map((x) => (
          <label key={x.id} className={`flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-btn border p-3 ${pilih === x.id ? "border-primary ring-2 ring-primary-soft" : "border-slate-200"} ${x.sisa === 0 ? "opacity-50" : ""}`}>
            <span className="flex items-center gap-3 text-dark"><input type="radio" name="jenisTiketId" value={x.id} checked={pilih === x.id} disabled={x.sisa === 0} onChange={() => { setPilih(x.id); setJumlah(1); }} /><span><b>{x.nama}</b><span className="block text-xs font-normal text-body">{x.sisa > 0 ? `Sisa ${x.sisa}` : "Habis"}</span></span></span>
            <span className="num font-heading font-extrabold text-dark">{rp(x.harga)}</span>
          </label>
        ))}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="field"><span>Jumlah peserta</span>
            <select name="jumlah" value={jumlah} onChange={(e) => setJumlah(Number(e.target.value))}>{Array.from({ length: maks }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
          <label className="field"><span>Kode promo (opsional)</span><input name="kodePromo" placeholder="Mis. SDMHEBAT" autoCapitalize="characters" /></label>
        </div>
        {jumlah > 1 && <p className="text-xs text-body">Nama tiap peserta tambahan bisa diubah di menu Tiket Saya setelah pembayaran.</p>}
      </fieldset>
      <fieldset className="card grid gap-4 p-5 sm:grid-cols-2">
        <legend className="sr-only">Data peserta</legend>
        <h2 className="text-lg font-bold sm:col-span-2">Data peserta</h2>
        <label className="field sm:col-span-2"><span>Nama lengkap (dicetak di sertifikat)</span><input name="namaSertifikat" required minLength={3} defaultValue={user.nama} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required defaultValue={user.email} /></label>
        <label className="field"><span>Nomor WhatsApp</span><input name="whatsapp" type="tel" required defaultValue={user.telepon} placeholder="081234567890" /></label>
        <label className="field"><span>Instansi / perusahaan</span><input name="instansi" required defaultValue={user.instansi} /></label>
        <label className="field"><span>Jabatan (opsional)</span><input name="jabatan" defaultValue={user.jabatan} /></label>
      </fieldset>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div><div className="text-sm text-body">Subtotal ({t.nama} × {jumlah})</div><div className="num font-heading text-2xl font-extrabold">{rp(t.harga * jumlah)}</div><div className="text-xs text-body">Diskon promo dihitung di langkah berikutnya.</div></div>
        <button className="btn-accent" disabled={pending}>{pending ? "Memproses…" : t.harga === 0 ? "Daftar sekarang" : "Lanjut ke pembayaran"}</button>
      </div>
      <p className="text-xs text-body">Dengan mendaftar, Anda setuju data Anda dibagikan ke penyelenggara acara ini untuk keperluan acara dan sertifikat.</p>
    </form>
  );
}
