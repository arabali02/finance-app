"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { useSubmit } from "@/lib/ui/useSubmit";
import { addFixedCost, deleteFixedCost, updateFixedCost, type SettingsState } from "./actions";
import { formatTenge } from "@/lib/finance/format";
import type { Category, FixedCostRow } from "@/lib/data/refs";
import type { Store } from "@/lib/finance/types";

function Row({ c, where }: { c: FixedCostRow; where: string }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (r.error) alert(r.error);
    });
  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="font-medium">{c.name}</div>
        <div className="text-xs text-muted">{where}</div>
        <div className="mt-1 flex gap-4 text-sm">
          <button
            type="button"
            disabled={pending}
            className="text-accent"
            onClick={() => {
              const v = prompt(`Новая сумма в месяц для «${c.name}», ₸`, String(c.amount));
              if (v !== null) run(() => updateFixedCost(c.id, v));
            }}
          >
            Изменить сумму
          </button>
          <button type="button" disabled={pending} className="text-negative" onClick={() => confirm(`Удалить «${c.name}»?`) && run(() => deleteFixedCost(c.id))}>
            Удалить
          </button>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-semibold">{formatTenge(c.amount)}</div>
        <div className="text-xs text-muted">в месяц</div>
      </div>
    </li>
  );
}

export function FixedCosts({ costs, stores, categories }: { costs: FixedCostRow[]; stores: Store[]; categories: Category[] }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(addFixedCost, {});
  const submit = useSubmit(action);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state.ok]);
  const biz = categories.filter((c) => c.scope === "business" && c.kind === "expense");
  const storeName = (id: string | null) => (id ? stores.find((s) => s.id === id)?.name ?? "" : "Общий (делится между магазинами)");
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "";
  const total = costs.reduce((a, c) => a + c.amount, 0);

  return (
    <section className="card space-y-3">
      <div>
        <h2 className="font-semibold">Постоянные расходы в месяц</h2>
        <p className="text-sm text-muted">
          Аренда, зарплата и другие ежемесячные суммы. В прибыль идут по дням: за сегодня — доля месяца, за месяц — вся сумма.
          Не вносите их ещё раз через «+».
        </p>
      </div>
      {costs.length > 0 && (
        <>
          <ul className="divide-y divide-border">
            {costs.map((c) => (
              <Row key={c.id} c={c} where={`${storeName(c.store_id)} · ${catName(c.category_id)}`} />
            ))}
          </ul>
          <div className="flex justify-between border-t border-border pt-2 text-sm">
            <span className="text-muted">Итого в месяц</span>
            <span className="font-semibold">{formatTenge(total)}</span>
          </div>
        </>
      )}
      <form ref={ref} onSubmit={submit} className="space-y-2 border-t border-border pt-3">
        <input name="name" placeholder="Название: Аренда KEMEL" className="field" aria-label="Название" />
        <div className="grid grid-cols-2 gap-2">
          <select name="store_id" className="field" aria-label="Магазин" defaultValue={stores[0]?.id}>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
            <option value="shared">Общий</option>
          </select>
          <select name="category_id" className="field" aria-label="Категория">
            {biz.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <input name="amount" inputMode="numeric" placeholder="Сумма в месяц, ₸" className="field" aria-label="Сумма в месяц" />
        {state.error && <p role="alert" className="text-sm text-negative">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full">{pending ? "Сохраняем…" : "Добавить постоянный расход"}</button>
      </form>
    </section>
  );
}
