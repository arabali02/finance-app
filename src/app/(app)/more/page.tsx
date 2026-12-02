import Link from "next/link";
import { MORE_ITEMS, Icon } from "@/components/navItems";

export default function MorePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Ещё</h1>
      <ul className="card divide-y divide-border p-0">
        {MORE_ITEMS.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="flex items-center gap-3 px-4 py-4 text-base active:bg-surface-2">
              <Icon d={it.icon} />
              <span className="flex-1">{it.label}</span>
              <span className="text-muted">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
