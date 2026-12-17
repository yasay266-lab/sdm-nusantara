"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { daftar, masuk } from "@/app/actions/auth";
import { JENIS_PENYELENGGARA, label } from "@/lib/constants";

function Kirim({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button className="btn-primary w-full" disabled={pending}>{pending ? "Memproses…" : children}</button>;
}

const DEMO = [
  ["Peserta", "peserta@sdmnusantara.id"],
  ["Penyelenggara", "penyelenggara@sdmnusantara.id"],
  ["Admin", "admin@sdmnusantara.id"],
];

export function FormMasuk({ lanjut, demo }: { lanjut?: string; demo?: boolean }) {
  const [state, action] = useActionState(masuk, undefined);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  return (
    <div className="grid gap-6">
      <form action={action} className="grid gap-4">
        <input type="hidden" name="lanjut" value={lanjut ?? ""} />
        {state?.galat && <p role="alert" className="rounded-btn bg-danger-soft px-3 py-2 text-sm text-danger">{state.galat}</p>}
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Password</span><input name="password" type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        <Kirim>Masuk</Kirim>
      </form>
      {demo && <div className="rounded-card border border-dashed border-slate-300 p-4">
        <p className="text-sm font-semibold text-dark">Akun demo</p>
        <p className="mb-3 text-xs text-body">Klik untuk mengisi otomatis, lalu tekan Masuk. Password semua akun: demo1234.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {DEMO.map(([l, e]) => (
            <button key={e} type="button" className="btn-outline text-sm" onClick={() => { setEmail(e!); setPw("demo1234"); }}>Masuk sebagai {l}</button>
          ))}
        </div>
      </div>}
    </div>
  );
}

export function FormDaftar({ peranAwal, lanjut }: { peranAwal: "PESERTA" | "PENYELENGGARA"; lanjut?: string }) {
  const [state, action] = useActionState(daftar, undefined);
  const [peran, setPeran] = useState(peranAwal);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="lanjut" value={lanjut ?? ""} />
      {state?.galat && <p role="alert" className="rounded-btn bg-danger-soft px-3 py-2 text-sm text-danger">{state.galat}</p>}
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-body">Saya ingin…</legend>
        {(["PESERTA", "PENYELENGGARA"] as const).map((p) => (
          <label key={p} className={`flex min-h-[64px] cursor-pointer items-center gap-3 rounded-btn border p-3 ${peran === p ? "border-primary bg-primary-soft/50" : "border-slate-300"}`}>
            <input type="radio" name="peran" value={p} checked={peran === p} onChange={() => setPeran(p)} />
            <span className="text-dark"><b>{p === "PESERTA" ? "Ikut pelatihan" : "Menyelenggarakan acara"}</b><br /><span className="text-xs font-normal text-body">{p === "PESERTA" ? "Cari, daftar, dapat sertifikat" : "Lembaga, HR korporat, asosiasi"}</span></span>
          </label>
        ))}
      </fieldset>
      <label className="field"><span>Nama lengkap</span><input name="nama" required minLength={3} autoComplete="name" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
        <label className="field"><span>Nomor WhatsApp</span><input name="telepon" type="tel" required placeholder="081234567890" autoComplete="tel" /></label>
      </div>
      <label className="field"><span>Password</span><input name="password" type="password" required minLength={8} autoComplete="new-password" /><span className="text-xs font-normal">Minimal 8 karakter.</span></label>
      {peran === "PENYELENGGARA" && (
        <div className="grid gap-4 rounded-card bg-slate-50 p-4">
          <p className="text-sm text-body">Akun penyelenggara diverifikasi admin sebelum bisa menerbitkan acara. Anda tetap bisa menyiapkan draf acara selama menunggu.</p>
          <label className="field"><span>Nama lembaga</span><input name="namaLembaga" required /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field"><span>Jenis lembaga</span><select name="jenisLembaga" required defaultValue="">{[<option key="" value="" disabled>Pilih</option>, ...JENIS_PENYELENGGARA.map((j) => <option key={j} value={j}>{label(j)}</option>)]}</select></label>
            <label className="field"><span>Kota</span><input name="kotaLembaga" /></label>
          </div>
          <label className="field"><span>NIB (opsional)</span><input name="nib" inputMode="numeric" /></label>
        </div>
      )}
      <Kirim>Buat akun</Kirim>
    </form>
  );
}
