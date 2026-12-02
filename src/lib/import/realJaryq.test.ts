// Настоящий Excel Beksar (не хранится в репозитории): JARYQ_STOCK_XLSX=… npx vitest run src/lib/import/realJaryq.test.ts
import { it, expect } from "vitest";
import fs from "node:fs";
import { readXlsxRows } from "./excel";
import { parseByHeaders } from "./headers";

const file = process.env.JARYQ_STOCK_XLSX;

it.skipIf(!file)("Beksar «Остаток товаров и продажи за период» (Jaryq)", async () => {
  const r = parseByHeaders(await readXlsxRows(fs.readFileSync(file!)));
  expect(r.kind).toBe("stock");
  if (r.kind !== "stock") return;
  expect(r.store).toBe("Jaryq");
  expect(r.hasCost).toBe(false);
  expect(r.rows.length).toBe(1578);
  console.log({ items: r.rows.length, qty: r.rows.reduce((a, p) => a + p.qty, 0), atPrice: r.rows.reduce((a, p) => a + p.qty * p.price, 0) });
});
