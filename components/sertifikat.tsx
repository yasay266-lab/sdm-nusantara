import { Qr } from "@/components/qr";
import { tanggal } from "@/lib/format";

type C = { nomor: string; nama: string; judulAcara: string; penyelenggara: string; tanggalAcara: Date; jamPelajaran: number };

/** Tampilan sertifikat siap cetak (Ctrl+P → Simpan sebagai PDF). */
export async function Sertifikat({ c, baseUrl }: { c: C; baseUrl: string }) {
  const url = `${baseUrl}/verifikasi?nomor=${encodeURIComponent(c.nomor)}`;
  return (
    <div className="mx-auto aspect-[1.414] w-full max-w-4xl bg-[#fffdf7] p-3 text-slate-800 shadow-xl print:shadow-none">
      <div className="flex h-full flex-col items-center justify-between rounded border-[6px] border-double border-primary p-6 text-center sm:p-10">
        <div className="grid gap-1">
          <span className="text-xs font-semibold tracking-[.3em] text-body">SERTIFIKAT</span>
          <h2 className="font-heading text-2xl font-extrabold text-primary sm:text-4xl">Keikutsertaan</h2>
        </div>
        <div className="grid gap-2">
          <span className="text-sm">Diberikan kepada</span>
          <span className="mx-auto border-b-2 border-accent px-6 pb-1 font-heading text-2xl font-extrabold text-dark sm:text-4xl">{c.nama}</span>
          <span className="text-sm">atas partisipasinya dalam</span>
          <b className="font-heading text-lg sm:text-2xl">{c.judulAcara}</b>
          <span className="text-sm">diselenggarakan oleh {c.penyelenggara} pada {tanggal(c.tanggalAcara)}{c.jamPelajaran ? ` (${c.jamPelajaran} jam pelajaran)` : ""}</span>
        </div>
        <div className="flex w-full items-end justify-between gap-4 text-left text-xs">
          <div><div>Nomor sertifikat</div><b className="font-mono text-sm">{c.nomor}</b><div className="mt-1 text-body">Pindai QR untuk memeriksa keaslian di SDM Nusantara.</div></div>
          <Qr text={url} size={96} label={`QR verifikasi ${c.nomor}`} />
        </div>
      </div>
    </div>
  );
}
