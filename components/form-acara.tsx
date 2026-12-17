"use client";

import { useActionState, useState } from "react";
import { FORMAT_ACARA, JENIS_ACARA, TINGKAT, ZONA, label } from "@/lib/constants";

type Awal = {
  judul?: string; jenis?: string; kategoriId?: number; format?: string; deskripsi?: string; agenda?: string; pembicara?: string;
  tanggal?: string; tanggalSelesai?: string; jamMulai?: string; jamSelesai?: string; zonaWaktu?: string; provinsiId?: number | null;
  kota?: string | null; alamat?: string | null; linkDaring?: string | null; tingkat?: string; jamPelajaran?: number; adaSertifikat?: boolean;
  tiket?: { nama: string; harga: number; kuota: number; terjual: number }[];
};
type Aksi = (s: { galat?: string } | undefined, fd: FormData) => Promise<{ galat?: string } | undefined>;

export function FormAcara({ aksi, awal = {}, kategori, provinsi, terbit }: { aksi: Aksi; awal?: Awal; kategori: { id: number; nama: string }[]; provinsi: { id: number; nama: string; zona: string }[]; terbit: boolean }) {
  const [state, action, pending] = useActionState(aksi, undefined);
  const [format, setFormat] = useState(awal.format ?? "LURING");
  const [zona, setZona] = useState(awal.zonaWaktu ?? "WIB");
  const [tiket, setTiket] = useState(awal.tiket?.length ? awal.tiket : [{ nama: "Reguler", harga: 0, kuota: 100, terjual: 0 }]);
  return (
    <form action={action} className="grid gap-6">
      {state?.galat && <p role="alert" className="rounded-btn border border-danger bg-danger-soft px-4 py-3 text-sm text-danger">{state.galat}</p>}
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="text-lg font-bold sm:col-span-2">1. Informasi dasar</h2>
        <label className="field sm:col-span-2"><span>Judul acara</span><input name="judul" required minLength={10} maxLength={140} defaultValue={awal.judul} /></label>
        <label className="field"><span>Jenis</span><select name="jenis" defaultValue={awal.jenis ?? "PELATIHAN"}>{JENIS_ACARA.map((j) => <option key={j} value={j}>{label(j)}</option>)}</select></label>
        <label className="field"><span>Kategori</span><select name="kategoriId" defaultValue={awal.kategoriId ?? kategori[0]?.id}>{kategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</select></label>
        <label className="field"><span>Tingkat</span><select name="tingkat" defaultValue={awal.tingkat ?? "DASAR"}>{TINGKAT.map((j) => <option key={j} value={j}>{label(j)}</option>)}</select></label>
        <label className="field"><span>Jam pelajaran (JP)</span><input name="jamPelajaran" type="number" min={0} max={200} defaultValue={awal.jamPelajaran ?? 0} /></label>
        <label className="field sm:col-span-2"><span>Deskripsi</span><textarea name="deskripsi" required minLength={40} rows={5} defaultValue={awal.deskripsi} placeholder="Untuk siapa acara ini, apa yang dipelajari, dan manfaatnya." /></label>
        <label className="field"><span>Agenda (satu baris per sesi)</span><textarea name="agenda" rows={5} defaultValue={awal.agenda} /></label>
        <label className="field"><span>Pembicara (satu baris: Nama - Jabatan)</span><textarea name="pembicara" rows={5} defaultValue={awal.pembicara} placeholder={"Rina Wulandari - HR Director\nAndi Pratama - Konsultan"} /></label>
        <label className="flex items-center gap-2 font-normal text-dark sm:col-span-2"><input type="checkbox" name="adaSertifikat" defaultChecked={awal.adaSertifikat ?? true} /> Peserta mendapat e-sertifikat</label>
      </section>
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="text-lg font-bold sm:col-span-2">2. Jadwal & lokasi</h2>
        <label className="field"><span>Format</span><select name="format" value={format} onChange={(e) => setFormat(e.target.value)}>{FORMAT_ACARA.map((j) => <option key={j} value={j}>{label(j)}</option>)}</select></label>
        <label className="field"><span>Zona waktu</span><select name="zonaWaktu" value={zona} onChange={(e) => setZona(e.target.value)}>{ZONA.map((z) => <option key={z}>{z}</option>)}</select></label>
        <label className="field"><span>Tanggal mulai</span><input name="tanggal" type="date" required defaultValue={awal.tanggal} /></label>
        <label className="field"><span>Tanggal selesai (bila lebih dari sehari)</span><input name="tanggalSelesai" type="date" defaultValue={awal.tanggalSelesai} /></label>
        <label className="field"><span>Jam mulai ({zona})</span><input name="jamMulai" type="time" required defaultValue={awal.jamMulai ?? "09:00"} /></label>
        <label className="field"><span>Jam selesai ({zona})</span><input name="jamSelesai" type="time" required defaultValue={awal.jamSelesai ?? "16:00"} /></label>
        {format !== "DARING" && (
          <>
            <label className="field"><span>Provinsi</span><select name="provinsiId" defaultValue={awal.provinsiId ?? ""} required onChange={(e) => { const p = provinsi.find((x) => x.id === Number(e.target.value)); if (p) setZona(p.zona); }}><option value="">Pilih provinsi</option>{provinsi.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></label>
            <label className="field"><span>Kota / kabupaten</span><input name="kota" required defaultValue={awal.kota ?? ""} /></label>
            <label className="field sm:col-span-2"><span>Alamat lengkap tempat</span><input name="alamat" required defaultValue={awal.alamat ?? ""} /></label>
          </>
        )}
        {format !== "LURING" && <label className="field sm:col-span-2"><span>Tautan daring (Zoom/Meet/YouTube)</span><input name="linkDaring" type="url" required placeholder="https://" defaultValue={awal.linkDaring ?? ""} /><span className="text-xs font-normal">Hanya dikirim ke peserta yang sudah lunas.</span></label>}
      </section>
      <section className="card grid gap-3 p-5">
        <h2 className="text-lg font-bold">3. Tiket & kuota</h2>
        <p className="text-sm text-body">Harga 0 berarti gratis. Harga tiket yang sudah terjual tidak bisa diubah.</p>
        {tiket.map((t, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-end">
            <label className="field"><span>Nama tiket</span><input name="tiketNama" required defaultValue={t.nama} /></label>
            <label className="field"><span>Harga (Rp)</span><input name="tiketHarga" type="number" min={0} step={1000} required defaultValue={t.harga} readOnly={t.terjual > 0} /></label>
            <label className="field"><span>Kuota{t.terjual ? ` (terjual ${t.terjual})` : ""}</span><input name="tiketKuota" type="number" min={Math.max(1, t.terjual)} required defaultValue={t.kuota} /></label>
            <button type="button" className="btn-ghost text-danger" disabled={tiket.length === 1 || t.terjual > 0} onClick={() => setTiket(tiket.filter((_, j) => j !== i))} aria-label={`Hapus tiket ${t.nama}`}>Hapus</button>
          </div>
        ))}
        <button type="button" className="btn-outline w-fit" onClick={() => setTiket([...tiket, { nama: "", harga: 0, kuota: 50, terjual: 0 }])}>+ Tambah jenis tiket</button>
      </section>
      <div className="flex flex-wrap justify-end gap-2">
        {!terbit && <button name="aksi" value="draf" className="btn-outline" disabled={pending}>Simpan draf</button>}
        <button name="aksi" value="terbit" className="btn-accent" disabled={pending}>{pending ? "Menyimpan…" : terbit ? "Simpan perubahan" : "Simpan & terbitkan"}</button>
      </div>
    </form>
  );
}
