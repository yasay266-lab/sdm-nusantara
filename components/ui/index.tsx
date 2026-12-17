import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { label } from "@/lib/constants";

const WARNA_STATUS: Record<string, string> = {
  LUNAS: "g", TERBIT: "g", TERVERIFIKASI: "g", SELESAI: "n", BERHASIL: "g", TERKIRIM: "g", DITINDAKLANJUTI: "g",
  MENUNGGU_BAYAR: "o", MENUNGGU_REVIEW: "o", MENUNGGU: "o", DRAF: "o", DIPROSES: "o", BARU: "o", DITUNDA_JAM_TENANG: "o",
  KEDALUWARSA: "n", DIBATALKAN: "r", DITOLAK: "r", REFUND: "n", GAGAL: "r", DIABAIKAN: "n",
};
const KELAS = {
  g: "bg-success-soft text-success",
  o: "bg-accent-soft text-orange-700",
  r: "bg-danger-soft text-danger",
  n: "bg-slate-100 text-slate-600",
  b: "bg-primary-soft text-primary",
};

export function Pill({ children, tone = "b", className }: { children: ReactNode; tone?: keyof typeof KELAS; className?: string }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", KELAS[tone], className)}>{children}</span>;
}

export function StatusPill({ status }: { status: string }) {
  return <Pill tone={(WARNA_STATUS[status] as keyof typeof KELAS) ?? "n"}>{label(status) || status}</Pill>;
}

export function Kpi({ label: l, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: "accent" | "success" | "danger" }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-body">{l}</div>
      <div className={cn("num mt-1 font-heading text-2xl font-extrabold sm:text-3xl", tone === "accent" && "text-accent", tone === "success" && "text-success", tone === "danger" && "text-danger")}>{value}</div>
      {note ? <div className="mt-1 text-xs text-body">{note}</div> : null}
    </div>
  );
}

export function Empty({ title, children, href, cta }: { title: string; children?: ReactNode; href?: string; cta?: string }) {
  return (
    <div className="card grid place-items-center gap-2 px-6 py-12 text-center">
      <div aria-hidden className="grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-xl text-primary">○</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {children ? <p className="max-w-md text-body">{children}</p> : null}
      {href && cta ? <Link href={href} className="btn-primary mt-2">{cta}</Link> : null}
    </div>
  );
}

export function Flash({ pesan, galat }: { pesan?: string; galat?: string }) {
  if (!pesan && !galat) return null;
  return (
    <div role="status" className={cn("mb-4 rounded-btn border px-4 py-3 text-sm font-medium", galat ? "border-danger bg-danger-soft text-danger" : "border-success bg-success-soft text-success")}>
      {galat || pesan}
    </div>
  );
}

export function PageHead({ title, desc, children }: { title: string; desc?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {desc ? <p className="mt-1 text-body">{desc}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export function Field({ label: l, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("field", className)}>
      <span>{l}</span>
      {children}
      {hint ? <span className="text-xs font-normal text-body">{hint}</span> : null}
    </label>
  );
}

/** Bar horizontal sederhana untuk perbandingan. */
export function Bars({ rows, format = (n: number) => String(n) }: { rows: { label: string; value: number; href?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="grid gap-2">
      {rows.map((r) => {
        const isi = (
          <>
            <span className="truncate text-sm">{r.label}</span>
            <span className="h-3 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} /></span>
            <span className="num text-right text-sm font-semibold">{format(r.value)}</span>
          </>
        );
        const cls = "grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]";
        return r.href ? <Link key={r.label} href={r.href} className={cn(cls, "rounded hover:bg-slate-50")}>{isi}</Link> : <div key={r.label} className={cls}>{isi}</div>;
      })}
    </div>
  );
}
