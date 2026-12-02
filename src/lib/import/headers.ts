// Разбор отчётов Beksar из Excel: колонки находим по названиям в шапке, а не по номерам —
// так выгрузка переживёт лишние или переставленные колонки.
import { payMethod, type ProductRow, type SaleRow } from "./reports";

export type ReceiptRow = {
  date: string;
  article: string;
  barcode: string;
  name: string;
  color: string;
  size: string;
  qty: number;
  /** закуп за штуку (наличный или безналичный — какой указан) */
  cost: number;
};

export type HeaderParse =
  | { kind: "receipts"; store: string; from: string; to: string; rows: ReceiptRow[] }
  | { kind: "stock"; store: string; rows: ProductRow[]; /** есть ли в отчёте цена закупа */ hasCost: boolean }
  | { kind: "sales"; store: string; from: string; to: string; rows: SaleRow[] }
  | { kind: "unknown" };

const key = (s: string | undefined) => (s ?? "").toLowerCase().replace(/[^a-zа-яё0-9]/g, "");
const squash = (s: string | undefined) => (s ?? "").replace(/\s+/g, "");
const clean = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const dash = (s: string) => (s === "-" ? "" : s);
const num = (s: string | undefined) => Number(squash(s).replace(",", ".")) || 0;
const money = (s: string | undefined) => Math.round(num(s));

function isoDate(s: string): string | null {
  const t = squash(s);
  let m = /^(\d\d)\.(\d\d)\.(\d{4})/.exec(t);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = /^(\d{4})-(\d\d)-(\d\d)/.exec(t);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function findStore(rows: string[][]): string {
  for (const r of rows.slice(0, 8))
    for (const c of r) {
      const m = /(?:^|[\s:])(Kemel|Jaryq)(?=[\s,.]|$)/i.exec(clean(c));
      if (m) return m[1];
    }
  return "";
}

export function parseByHeaders(rows: string[][]): HeaderParse {
  const h = rows.findIndex((r) => r.some((c) => key(c).includes("штрихкод")) && r.some((c) => key(c).includes("наимен")));
  if (h < 0) return { kind: "unknown" };

  // вторая строка шапки («Цена | Сумма» под «Цена закупа»)
  const sub = rows[h + 1] ?? [];
  const hasSub = sub.some((c) => ["цена", "сумма"].includes(key(c))) && !sub.some((c) => /^\d{6,}$/.test(squash(c)));
  const labels = rows[h].map((c, i) => key(c) + (hasSub ? key(sub[i]) : ""));
  const col = (pred: (l: string) => boolean) => labels.findIndex(pred);
  const body = rows.slice(h + (hasSub ? 2 : 1));
  const store = findStore(rows.slice(0, h + 1));

  const c = {
    barcode: col((l) => l.includes("штрихкод")),
    article: col((l) => l.includes("артикул")),
    name: col((l) => l.includes("наимен")),
    date: col((l) => l.startsWith("дата")),
  };

  // «Отчет по приходу»: поступления товара с ценой закупа
  const receiptDate = col((l) => l.includes("датаприход"));
  if (receiptDate >= 0) {
    const qty = col((l) => l.startsWith("кол"));
    const costCols = labels.map((l, i) => (l.includes("закуп") && l.endsWith("цена") ? i : -1)).filter((i) => i >= 0);
    const color = col((l) => l.startsWith("цвет"));
    const size = col((l) => l.startsWith("размер"));
    const out: ReceiptRow[] = [];
    for (const r of body) {
      const date = isoDate(r[receiptDate] ?? "");
      const barcode = squash(r[c.barcode]);
      if (!date || !/^\d{6,}$/.test(barcode)) continue;
      out.push({
        date,
        article: squash(r[c.article]),
        barcode,
        name: clean(r[c.name]),
        color: color >= 0 ? dash(clean(r[color])) : "",
        size: size >= 0 ? dash(clean(r[size])) : "",
        qty: num(r[qty]),
        cost: Math.max(0, ...costCols.map((i) => money(r[i]))),
      });
    }
    const head = rows.slice(0, h).flat().map(clean).join(" ");
    const p = /с\s*(\d\d\.\d\d\.\d{4})\s*по\s*(\d\d\.\d\d\.\d{4})/.exec(head);
    const dates = out.map((x) => x.date).sort();
    return {
      kind: "receipts",
      store,
      from: p ? isoDate(p[1])! : dates[0] ?? "",
      to: p ? isoDate(p[2])! : dates[dates.length - 1] ?? "",
      rows: out,
    };
  }

  if (c.date >= 0) {
    const sum = col((l) => l === "сумма");
    const qty = col((l) => l.startsWith("кол"));
    const method = col((l) => l.includes("способ"));
    const note = col((l) => l.includes("примеч"));
    if (sum < 0 || method < 0) return { kind: "unknown" };
    const out: SaleRow[] = [];
    for (const r of body) {
      const date = isoDate(r[c.date] ?? "");
      if (!date) continue;
      out.push({
        date,
        article: squash(r[c.article]),
        barcode: squash(r[c.barcode]),
        name: clean(r[c.name]),
        qty: num(r[qty]) || 1,
        sum: money(r[sum]),
        method: payMethod(r[method] ?? ""),
        returned: note >= 0 && /возврат/i.test(r[note] ?? ""),
      });
    }
    const head = rows.slice(0, h).flat().map(clean).join(" ");
    const p = /(\d\d\.\d\d\.\d{4})\s*-\s*(\d\d\.\d\d\.\d{4})/.exec(head);
    const dates = out.map((s) => s.date).sort();
    return {
      kind: "sales",
      store,
      from: p ? isoDate(p[1])! : dates[0] ?? "",
      to: p ? isoDate(p[2])! : dates[dates.length - 1] ?? "",
      rows: out,
    };
  }

  const cost = col((l) => l.includes("закуп") && !l.includes("сумм"));
  let price = col((l) => l.includes("продаж") && !l.includes("сумм") && !l.includes("продано"));
  // «Остаток товаров и продажи за период»: «Цена товара» — цена продажи, закупа нет
  if (price < 0) price = col((l) => l.startsWith("цена") && !l.includes("закуп") && !l.includes("сумм"));
  const hasQtyCol = labels.some((l) => l.includes("остат") || l.includes("всего") || l.startsWith("кол"));
  if (cost < 0 && (price < 0 || !hasQtyCol)) return { kind: "unknown" };
  let qty = col((l) => l.includes("всего"));
  if (qty < 0) qty = col((l) => (l.startsWith("кол") || l.includes("остат")) && !l.includes("упаков"));
  const color = col((l) => l.startsWith("цвет"));
  const size = col((l) => l.startsWith("размер"));
  const out: ProductRow[] = [];
  for (const r of body) {
    const barcode = squash(r[c.barcode]);
    if (!/^\d{6,}$/.test(barcode)) continue;
    out.push({
      article: squash(r[c.article]),
      barcode,
      name: clean(r[c.name]),
      color: color >= 0 ? dash(clean(r[color])) : "",
      size: size >= 0 ? dash(clean(r[size])) : "",
      qty: qty >= 0 ? num(r[qty]) : 0,
      cost: cost >= 0 ? money(r[cost]) : 0,
      price: price >= 0 ? money(r[price]) : 0,
    });
  }
  return { kind: "stock", store, rows: out, hasCost: cost >= 0 };
}
