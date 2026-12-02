"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { importReceipts, importSales, importStock } from "./actions";
import { detectReport, parseSales, parseStock, type ProductRow, type SaleRow } from "@/lib/import/reports";
import { extractRows } from "@/lib/import/pdfTable";
import { parseByHeaders, type ReceiptRow } from "@/lib/import/headers";
import { formatTenge } from "@/lib/finance/format";

type Parsed =
  | { file: string; kind: "stock"; store: string; rows: ProductRow[]; hasCost: boolean }
  | { file: string; kind: "sales"; store: string; from: string; to: string; rows: SaleRow[] }
  | { file: string; kind: "receipts"; store: string; from: string; to: string; rows: ReceiptRow[] }
  | { file: string; kind: "error"; error: string };

const ru = (d: string) => d.split("-").reverse().join(".");
const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};

async function readXlsx(file: File): Promise<Parsed> {
  try {
    const { readXlsxRows } = await import("@/lib/import/excel");
    const r = parseByHeaders(await readXlsxRows(await file.arrayBuffer()));
    if (r.kind === "unknown")
      return { file: file.name, kind: "error", error: "Не нашёл колонки отчёта (Штрихкод, Наименование, Цена закупа или Дата, Сумма)" };
    return { file: file.name, ...r };
  } catch {
    return { file: file.name, kind: "error", error: "Не удалось прочитать Excel" };
  }
}

async function readFile(file: File): Promise<Parsed> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) return readXlsx(file);
  if (name.endsWith(".xls")) return { file: file.name, kind: "error", error: "Старый формат .xls — сохраните как .xlsx или выгрузите в PDF" };
  return readPdf(file);
}

async function readPdf(file: File): Promise<Parsed> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const rows = await extractRows(new Uint8Array(await file.arrayBuffer()), pdfjs as never);
    const info = detectReport(rows);
    if (info.kind === "unknown") return { file: file.name, kind: "error", error: "Не похоже на отчёт кассы (остатки или продажи)" };
    if (info.kind === "stock") return { file: file.name, kind: "stock", store: info.store, rows: parseStock(rows), hasCost: true };
    return { file: file.name, kind: "sales", store: info.store, from: info.from, to: info.to, rows: parseSales(rows) };
  } catch {
    return { file: file.name, kind: "error", error: "Не удалось прочитать PDF" };
  }
}

export function ImportReports({ stores }: { stores: string[] }) {
  const router = useRouter();
  const [parsed, setParsed] = useState<Parsed[]>([]);
  const [busy, setBusy] = useState<"read" | "save" | null>(null);
  const [results, setResults] = useState<{ ok: boolean; text: string }[]>([]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setResults([]);
    setBusy("read");
    const list = await Promise.all([...files].map(readFile));
    // остатки и приход раньше продаж: из них берётся закуп
    const order = { stock: 0, receipts: 1, sales: 2, error: 3 } as const;
    list.sort((a, b) => order[a.kind] - order[b.kind]);
    setParsed(list);
    setBusy(null);
  }

  async function save() {
    setBusy("save");
    const out: { ok: boolean; text: string }[] = [];
    for (const p of parsed) {
      if (p.kind === "error") continue;
      if (!p.store) {
        out.push({ ok: false, text: `${p.file}: выберите магазин` });
        continue;
      }
      const r =
        p.kind === "stock"
          ? await importStock(p.store, p.rows, p.hasCost)
          : p.kind === "receipts"
            ? await importReceipts(p.store, p.rows, p.from, p.to)
            : await importSales(p.store, p.rows);
      out.push({ ok: !r.error, text: r.error ?? r.message ?? "" });
    }
    setResults(out);
    setParsed([]);
    setBusy(null);
    router.refresh();
  }

  const ready = parsed.some((p) => p.kind !== "error");

  return (
    <section className="card space-y-3">
      <div>
        <h2 className="font-semibold">Загрузить отчёты из кассы</h2>
        <p className="text-sm text-muted">
          Отчёты из Beksar: остатки, продажи, приход — PDF или Excel. Можно выбрать сразу несколько файлов.
        </p>
      </div>
      <label className="btn-ghost block cursor-pointer text-center">
        {busy === "read" ? "Читаем файлы…" : "Выбрать файлы (PDF или Excel)"}
        <input
          type="file"
          accept="application/pdf,.pdf,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          multiple
          className="sr-only"
          disabled={!!busy}
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {parsed.length > 0 && (
        <ul className="space-y-2 text-sm">
          {parsed.map((p, i) => (
            <li key={i} className="rounded-xl bg-surface-2 p-3">
              <div className="truncate text-xs text-muted">{p.file}</div>
              {p.kind === "error" && <div className="text-negative">{p.error}</div>}
              {p.kind !== "error" && (
                <label className="mb-1 flex items-center gap-2">
                  <span className="text-xs text-muted">Магазин</span>
                  <select
                    value={stores.find((s) => s.toLowerCase() === p.store.toLowerCase()) ?? ""}
                    onChange={(e) => setParsed((list) => list.map((q, j) => (j === i ? { ...q, store: e.target.value } : q)))}
                    className="rounded-lg border border-border bg-surface px-2 py-1 text-sm"
                  >
                    <option value="">— выберите —</option>
                    {stores.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}
              {p.kind === "stock" && (
                <div>
                  <b>Остатки {p.store}</b>: {p.rows.length} {plural(p.rows.length, "позиция", "позиции", "позиций")},{" "}
                  {p.rows.reduce((a, r) => a + r.qty, 0)} шт.
                  {p.hasCost ? (
                    <> на {formatTenge(p.rows.reduce((a, r) => a + r.qty * r.cost, 0))} по закупу</>
                  ) : (
                    <div className="text-xs text-muted">
                      В этом отчёте нет цены закупа — обновятся остатки и цены продажи. Для прибыли нужен «Отчет по остаткам товаров» с ценой закупа.
                    </div>
                  )}
                </div>
              )}
              {p.kind === "receipts" && (
                <div>
                  <b>Приход {p.store}</b> {ru(p.from)} — {ru(p.to)}: {p.rows.length}{" "}
                  {plural(p.rows.length, "поступление", "поступления", "поступлений")}, {p.rows.reduce((a, r) => a + r.qty, 0)} шт. на{" "}
                  {formatTenge(p.rows.reduce((a, r) => a + r.qty * r.cost, 0))}
                  <div className="text-xs text-muted">Обновится закуп этих товаров и закупки по дням за этот период.</div>
                </div>
              )}
              {p.kind === "sales" && (
                <div>
                  <b>Продажи {p.store}</b> {ru(p.from)} — {ru(p.to)}: {p.rows.length} {plural(p.rows.length, "продажа", "продажи", "продаж")} на{" "}
                  {formatTenge(p.rows.reduce((a, r) => a + r.sum, 0))}
                  <div className="text-xs text-muted">Итоги дней за этот период заменятся данными из отчёта.</div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {ready && (
        <button type="button" className="btn-primary w-full" disabled={!!busy} onClick={save}>
          {busy === "save" ? "Сохраняем…" : "Загрузить на сайт"}
        </button>
      )}
      {results.map((r, i) => (
        <p key={i} role={r.ok ? "status" : "alert"} className={`text-sm ${r.ok ? "text-positive" : "text-negative"}`}>
          {r.ok ? "✓ " : ""}
          {r.text}
        </p>
      ))}
    </section>
  );
}
