// Пункты меню и иконка — без "use client", чтобы их могли использовать и серверные страницы.

export type Item = { href: string; label: string; icon: string };

export const I = {
  home: "M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  ops: "M4 6h16M4 12h16M4 18h10",
  products: "M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8",
  reports: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  personal: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0",
  goals: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-5a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 1-2-1-1-2h-4l-1 2-2 1-2-1-2 4 2 1-2 1 2 4 2-1 2 1 1 2h4l1-2 2-1 2 1 2-4z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

export const ALL: Item[] = [
  { href: "/", label: "Главная", icon: I.home },
  { href: "/operations", label: "Операции", icon: I.ops },
  { href: "/products", label: "Товары", icon: I.products },
  { href: "/reports", label: "Отчёты", icon: I.reports },
  { href: "/personal", label: "Личное", icon: I.personal },
  { href: "/goals", label: "Цели", icon: I.goals },
  { href: "/settings", label: "Настройки", icon: I.settings },
];

// На телефоне внизу — Главная, Операции, «+», Товары, «Ещё»; остальное в «Ещё».
export const MORE_ITEMS = ALL.slice(3);

export function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

