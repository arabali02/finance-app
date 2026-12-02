import { it, expect } from "vitest";
import { fixedCostsForPeriod } from "./fixed";

const rent = { storeId: "A", categoryId: "rent", amount: 300000 };

it("полный месяц — вся сумма", () => {
  expect(fixedCostsForPeriod([rent], "2026-12-01", "2026-12-31")).toEqual([
    { storeId: "A", categoryId: "rent", date: "2026-12-01", amount: 300000 },
  ]);
});

it("один день — доля месяца", () => {
  expect(fixedCostsForPeriod([rent], "2026-12-02", "2026-12-02")[0].amount).toBe(Math.round(300000 / 31));
});

it("период через границу месяцев — по дням каждого месяца", () => {
  // 16 дней ноября (30 дней) + 14 дней декабря (31 день)
  expect(fixedCostsForPeriod([rent], "2026-11-15", "2026-12-14")[0].amount).toBe(Math.round(300000 * 16 / 30 + 300000 * 14 / 31));
});

it("общий расход и пустой список", () => {
  expect(fixedCostsForPeriod([{ storeId: null, categoryId: "ads", amount: 31000 }], "2026-12-01", "2026-12-10")[0]).toEqual({
    storeId: null, categoryId: "ads", date: "2026-12-01", amount: 10000,
  });
  expect(fixedCostsForPeriod([], "2026-12-01", "2026-12-31")).toEqual([]);
});
