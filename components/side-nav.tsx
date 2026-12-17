"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SideNav({ items, dark }: { items: [string, string][]; dark?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Menu" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(([href, l]) => {
        const on = href === path || (href.split("/").length > 2 && path.startsWith(href + "/"));
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={`whitespace-nowrap rounded-btn px-3 py-2.5 text-sm font-medium ${on ? (dark ? "bg-primary text-white" : "bg-primary text-white") : dark ? "text-slate-300 hover:bg-dark-2" : "text-body hover:bg-slate-200"}`}>{l}</Link>
        );
      })}
    </nav>
  );
}
