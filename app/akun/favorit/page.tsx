import { db } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { sekarang } from "@/lib/services/jam";
import { includeKartu } from "@/lib/services/katalog";
import { EventCard } from "@/components/event-card";
import { Empty } from "@/components/ui";

export default async function Favorit() {
  const u = await wajibMasuk();
  const now = await sekarang();
  const list = await db.acara.findMany({ where: { favorit: { some: { pesertaId: u.id } } }, include: includeKartu, orderBy: { mulai: "asc" } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold sm:text-3xl">Favorit</h1>
      {list.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((a) => <EventCard key={a.id} a={a} now={now} />)}</div> : <Empty title="Belum ada acara tersimpan" href="/acara" cta="Jelajahi acara">Tekan tombol ♡ Simpan di halaman acara untuk menyimpannya di sini.</Empty>}
    </div>
  );
}
