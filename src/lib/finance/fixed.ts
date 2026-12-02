import type { Expense } from "./types";

export type FixedCost = { storeId: string | null; categoryId: string; amount: number };

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** Доля месячных постоянных расходов за период: каждый день = сумма / дней в этом месяце. */
export function fixedCostsForPeriod(costs: FixedCost[], from: string, to: string): Expense[] {
  if (!costs.length || from > to) return [];
  let share = 0; // сколько «месяцев» попадает в период (дробно)
  const d = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (d <= end) {
    share += 1 / daysInMonth(d.getUTCFullYear(), d.getUTCMonth());
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return costs.map((c) => ({ storeId: c.storeId, categoryId: c.categoryId, date: from, amount: Math.round(c.amount * share) }));
}
