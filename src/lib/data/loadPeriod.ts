import { createServerClient } from "@/lib/supabase/server";
import { getFixedCosts, getStores, getTaxRate } from "./refs";
import { fixedCostsForPeriod } from "@/lib/finance/fixed";
import { mapPeriodTotals, type PeriodTotalsJson } from "./periodTotals";
import type { DaySale, Expense, Store } from "@/lib/finance/types";

export type PeriodData = {
  stores: Store[];
  sales: DaySale[];
  expenses: Expense[];
  purchasesTotal: number;
  drawsTotal: number;
  taxRate: number;
};

export async function loadPeriod(from: string, to: string): Promise<PeriodData> {
  const sb = await createServerClient();
  const [stores, taxRate, fixed, totals] = await Promise.all([
    getStores(),
    getTaxRate(),
    getFixedCosts(),
    sb.rpc("period_totals", { p_from: from, p_to: to }),
  ]);
  if (totals.error) throw totals.error;
  const mapped = mapPeriodTotals(totals.data as PeriodTotalsJson, from);
  // постоянные расходы (аренда, зарплата…) — долей за дни периода
  const fixedShare = fixedCostsForPeriod(
    fixed.map((f) => ({ storeId: f.store_id, categoryId: f.category_id, amount: f.amount })),
    from,
    to,
  );
  return { stores, taxRate, ...mapped, expenses: [...mapped.expenses, ...fixedShare] };
}
