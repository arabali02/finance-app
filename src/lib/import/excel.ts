// Excel (.xlsx) → строки таблицы как текст (тот же вид, что у PDF-таблиц).
import ExcelJS from "exceljs";

function text(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) {
    const d = String(v.getUTCDate()).padStart(2, "0");
    const m = String(v.getUTCMonth() + 1).padStart(2, "0");
    return `${d}.${m}.${v.getUTCFullYear()}`;
  }
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("result" in v) return text(v.result as ExcelJS.CellValue);
    if ("text" in v) return String(v.text);
    return "";
  }
  return String(v);
}

export async function readXlsxRows(data: ArrayBuffer | Uint8Array): Promise<string[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data as ArrayBuffer);
  const out: string[][] = [];
  wb.eachSheet((ws) => {
    const width = ws.columnCount;
    ws.eachRow({ includeEmpty: false }, (row) => {
      const cells: string[] = [];
      // у объединённых ячеек ExcelJS отдаёт значение главной ячейки — шапка «Цена закупа» попадает в обе колонки
      for (let c = 1; c <= width; c++) cells.push(text(row.getCell(c).value).trim());
      if (cells.some(Boolean)) out.push(cells);
    });
  });
  return out;
}
