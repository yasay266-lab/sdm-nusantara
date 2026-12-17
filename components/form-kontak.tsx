"use client";

import { useActionState } from "react";
import { kirimKontak } from "@/app/actions/publik";

export function FormKontak() {
  const [state, action, pending] = useActionState(kirimKontak, undefined);
  if (state?.ok) return <div className="card p-6 text-success">Terima kasih, pesan Anda sudah kami terima. Tim kami akan menghubungi Anda lewat email.</div>;
  return (
    <form action={action} className="card grid gap-3 p-6 sm:grid-cols-2">
      {state?.galat && <p role="alert" className="text-sm text-danger sm:col-span-2">{state.galat}</p>}
      <label className="field"><span>Nama</span><input name="nama" required minLength={3} /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required /></label>
      <label className="field sm:col-span-2"><span>Lembaga / instansi</span><input name="lembaga" required /></label>
      <label className="field sm:col-span-2"><span>Pesan</span><textarea name="pesan" required minLength={10} /></label>
      <button className="btn-primary sm:col-span-2" disabled={pending}>{pending ? "Mengirim…" : "Kirim pesan"}</button>
    </form>
  );
}
