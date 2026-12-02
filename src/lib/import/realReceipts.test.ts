// Настоящий «Отчет по приходу» Beksar (не в репозитории): JARYQ_RECEIPTS_XLSX=… npx vitest run src/lib/import/realReceipts.test.ts
import { it, expect } from "vitest";
import fs from "node:fs";
import { readXlsxRows } from "./excel";
import { parseByHeaders } from "./headers";

const file = process.env.JARYQ_RECEIPTS_XLSX;

it.skipIf(!file)("Beksar «Отчет по приходу» (Jaryq)", async () => {
  const r = parseByHeaders(await readXlsxRows(fs.readFileSync(file!)));
  expect(r.kind).toBe("receipts");
  if (r.kind !== "receipts") return;
  expect(r.store).toBe("Jaryq");
  expect(r.rows.length).toBe(167);
  expect(r.rows.every((x) => x.cost > 0)).toBe(true);
  console.log({ from: r.from, to: r.to, items: r.rows.length, qty: r.rows.reduce((a, x) => a + x.qty, 0), total: r.rows.reduce((a, x) => a + x.qty * x.cost, 0) });
});
