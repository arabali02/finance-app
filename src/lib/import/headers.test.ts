import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { readXlsxRows } from "./excel";
import { parseByHeaders } from "./headers";

async function xlsx(build: (ws: ExcelJS.Worksheet) => void) {
  const wb = new ExcelJS.Workbook();
  build(wb.addWorksheet("Отчет"));
  return readXlsxRows(await wb.xlsx.writeBuffer());
}

describe("Excel: отчёт по остаткам", () => {
  it("двухстрочная шапка с объединёнными «Цена закупа» / «Цена продажи»", async () => {
    const rows = await xlsx((ws) => {
      ws.addRow(["Отчет по остаткам товаров"]);
      ws.addRow(["Kemel"]);
      ws.addRow(["Артикул", "Штрихкод", "Наименование", "Цвет", "Размер", "Кол-во", "Количество в упаковке", "Всего, шт", "Цена закупа", "", "Цена продажи", ""]);
      ws.addRow(["", "", "", "", "", "", "", "", "Цена", "Сумма", "Цена", "Сумма"]);
      ws.mergeCells("I3:J3");
      ws.mergeCells("K3:L3");
      ws.addRow(["Барсетка"]);
      ws.addRow(["0105336122", "2027550168120", "Барсетка Kemel", "-", "-", 0, 1, 0, 4200, 0, 11900, 0]);
      ws.addRow(["0100596874", 2020039261022, "куртка Manzone (Черный / 3XL)", "Black", "3XL", 1, 1, 1, 21500, 21500, 29900, 29900]);
      ws.addRow(["Итого", "", "", "", "", 1, "", 1, "", 21500, "", 29900]);
    });
    const r = parseByHeaders(rows);
    expect(r.kind).toBe("stock");
    expect(r.kind === "stock" && r.store).toBe("Kemel");
    expect(r.kind === "stock" && r.hasCost).toBe(true);
    expect(r.kind === "stock" && r.rows).toEqual([
      { article: "0105336122", barcode: "2027550168120", name: "Барсетка Kemel", color: "", size: "", qty: 0, cost: 4200, price: 11900 },
      { article: "0100596874", barcode: "2020039261022", name: "куртка Manzone (Черный / 3XL)", color: "Black", size: "3XL", qty: 1, cost: 21500, price: 29900 },
    ]);
  });
});

describe("Excel: отчёт по продажам", () => {
  it("даты как дата Excel и как текст, способы оплаты, возвраты, период по датам", async () => {
    const rows = await xlsx((ws) => {
      ws.addRow(["Отчет по продажам"]);
      ws.addRow(["Дата", "Время", "Артикул", "Штрихкод", "Номенкл. номер", "Наименование", "Цвет", "Размер", "Количество", "Цена", "Скидка", "Сумма", "Сумма скидки", "Способ расчета", "Тип безнал. оплаты", "Клиент", "Продавец", "Примечание"]);
      ws.addRow([new Date(Date.UTC(2026, 9, 24)), "17:45:41", "0109566072", "2024913461121", "-", "Куртка", "Gray", "L", 1, 23900, 0, 23900, 0, "Безналичные", "Банковская карта", "Частное лицо", "Кассир", "-"]);
      ws.addRow(["25.10.2026", "10:31:28", "0101516042", "2025773460722", "-", "Ветровка", "White", "L", 2, 13000, 0, "26 000.00", 0, "Наличные", "-", "Частное лицо", "Кассир", "-"]);
      ws.addRow(["25.10.2026", "11:00:00", "0101516042", "2025773460722", "-", "Ветровка", "White", "L", 1, 13000, 0, 13000, 0, "Смешанный", "-", "Частное лицо", "Кассир", "Оформлен возврат №3 от 26.10.2026"]);
      ws.addRow(["", "", "", "", "", "", "", "", "", "ИТОГО:", "", 62900, 0]);
    });
    const r = parseByHeaders(rows);
    expect(r.kind).toBe("sales");
    if (r.kind !== "sales") return;
    expect(r.from).toBe("2026-10-24");
    expect(r.to).toBe("2026-10-25");
    expect(r.rows).toEqual([
      { date: "2026-10-24", article: "0109566072", barcode: "2024913461121", name: "Куртка", qty: 1, sum: 23900, method: "kaspi", returned: false },
      { date: "2026-10-25", article: "0101516042", barcode: "2025773460722", name: "Ветровка", qty: 2, sum: 26000, method: "cash", returned: false },
      { date: "2026-10-25", article: "0101516042", barcode: "2025773460722", name: "Ветровка", qty: 1, sum: 13000, method: "mixed", returned: true },
    ]);
  });
});

describe("Excel: «Остаток товаров и продажи за период» (без цены закупа)", () => {
  it("товары и цены читаются, закупа нет — hasCost=false", async () => {
    const rows = await xlsx((ws) => {
      for (const t of ["Остаток товаров и продажи за период", "Период: 01.11.2026 - 02.12.2026", "Торговые точки: Jaryq.store", "Дата формирования: 02.12.2026"]) {
        const r = ws.addRow([t]);
        ws.mergeCells(r.number, 1, r.number, 9);
      }
      ws.addRow([]);
      ws.addRow(["Наименование", "Цвет", "Размер", "Штрихкод", "Артикул", "Номенклатурный №", "Цена товара", "Остаток", "Продано за период"]);
      ws.addRow(["Asics зимний (Черный / 39)", "Black", "39", "2027251861525", "0108576056", "–", 16900, 0, 1]);
      ws.addRow(["Часы VIKEC", "-", "-", "2029400368051", "0105596159", "–", 9990, 2, 0]);
    });
    const r = parseByHeaders(rows);
    expect(r.kind).toBe("stock");
    if (r.kind !== "stock") return;
    expect(r.store).toBe("Jaryq");
    expect(r.hasCost).toBe(false);
    expect(r.rows).toEqual([
      { article: "0108576056", barcode: "2027251861525", name: "Asics зимний (Черный / 39)", color: "Black", size: "39", qty: 0, cost: 0, price: 16900 },
      { article: "0105596159", barcode: "2029400368051", name: "Часы VIKEC", color: "", size: "", qty: 2, cost: 0, price: 9990 },
    ]);
  });
});

describe("Excel: «Отчет по приходу»", () => {
  it("поступления: дата, количество, закуп (нал или безнал)", async () => {
    const rows = await xlsx((ws) => {
      ws.addRow(["Отчет по приходу"]);
      ws.addRow(["За период с 01.11.2026 по 02.12.2026"]);
      ws.addRow(["Склады: Jaryq.store"]);
      ws.addRow([]);
      ws.addRow(["Наименование", "Цвет", "Размер", "Артикул", "Штрихкод", "Н/номер", "Дата прихода", "Кол-во", "Поставщик", "В пути",
        "Цена закупа · Наличный расчет · Цена", "Цена закупа · Наличный расчет · Сумма", "Цена закупа · Безналичный расчет · Цена", "Цена закупа · Безналичный расчет · Сумма", "Цена продажи · Цена", "Цена продажи · Сумма"]);
      ws.addRow(["носки шт", "-", "-", "0101286126", "2028563168727", null, "02.11.2026", 30, "Без поставщика", "Нет", "250.00", "7500.00", 0, 0, "250.00", "7500.00"]);
      ws.addRow(["Jordan 4 (Черный / 39)", "Black", "39", "0104006846", "2027167369504", null, "02.11.2026", 2, "Без поставщика", "Нет", 0, 0, "8000.00", "16000.00", "8000.00", "16000.00"]);
      ws.addRow(["NB (Белый / 42)", "White", "42", "0105246054", "2023501868306", null, "01.12.2026", 1, "Без поставщика", "Нет", "7000.00", "7000.00", 0, 0, "7000.00", "7000.00"]);
    });
    const r = parseByHeaders(rows);
    expect(r.kind).toBe("receipts");
    if (r.kind !== "receipts") return;
    expect(r.store).toBe("Jaryq");
    expect([r.from, r.to]).toEqual(["2026-11-01", "2026-12-02"]);
    expect(r.rows).toEqual([
      { date: "2026-11-02", article: "0101286126", barcode: "2028563168727", name: "носки шт", color: "", size: "", qty: 30, cost: 250 },
      { date: "2026-11-02", article: "0104006846", barcode: "2027167369504", name: "Jordan 4 (Черный / 39)", color: "Black", size: "39", qty: 2, cost: 8000 },
      { date: "2026-12-01", article: "0105246054", barcode: "2023501868306", name: "NB (Белый / 42)", color: "White", size: "42", qty: 1, cost: 7000 },
    ]);
  });
});

it("незнакомая таблица", async () => {
  const rows = await xlsx((ws) => {
    ws.addRow(["Имя", "Телефон"]);
    ws.addRow(["Али", "777"]);
  });
  expect(parseByHeaders(rows).kind).toBe("unknown");
});
