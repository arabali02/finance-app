"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ALL, I, Icon, MORE_ITEMS, type Item } from "./navItems";

const MOBILE_MAIN = ALL.slice(0, 2);
const MOBILE_MAIN_2 = [ALL[2]];

export function Nav() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const moreActive = path.startsWith("/more") || MORE_ITEMS.some((it) => active(it.href));

  const tab = (it: Item, isActive: boolean) => (
    <Link
      key={it.href}
      href={it.href}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? "text-accent font-semibold" : "text-muted"}`}
    >
      <Icon d={it.icon} className="h-6 w-6" />
      {it.label}
    </Link>
  );

  return (
    <>
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-56 flex-col gap-1 border-r border-border bg-surface p-4">
        <div className="mb-6 px-2">
          <div className="figure text-3xl">Касса</div>
          <div className="text-xs text-muted">KEMEL · JARYQ</div>
        </div>
        {ALL.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${active(it.href) ? "bg-surface-2 font-semibold" : "text-muted hover:bg-surface-2"}`}
          >
            <Icon d={it.icon} />
            {it.label}
          </Link>
        ))}
        <Link href="/add" className="btn-primary mt-4 text-center">
          + Добавить
        </Link>
      </aside>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5 border-t border-border bg-surface/95 backdrop-blur pb-[max(env(safe-area-inset-bottom),0.5rem)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        {MOBILE_MAIN.map((it) => tab(it, active(it.href)))}
        <Link href="/add" aria-label="Добавить запись" className="flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-3xl leading-none text-accent-text shadow-md">
            +
          </span>
        </Link>
        {MOBILE_MAIN_2.map((it) => tab(it, active(it.href)))}
        {tab({ href: "/more", label: "Ещё", icon: I.more }, moreActive)}
      </nav>
    </>
  );
}
