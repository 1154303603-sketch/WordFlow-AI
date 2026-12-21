import Papa from "papaparse";
import { columns, titles } from "./model";
export async function read(file) {
  if (file.size > 10000000) throw Error("文件过大");
  if (/json$/i.test(file.name)) return JSON.parse(await file.text());
  let rows: any[];
  if (/xlsx$/i.test(file.name)) {
    const { Workbook } = await import("exceljs"),
      wb = new Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    rows = [];
    wb.worksheets[0].eachRow((r) =>
      rows.push((r.values as any[]).slice(1).map((c) => c?.text ?? c)),
    );
  } else {
    let p = Papa.parse(await file.text(), { skipEmptyLines: "greedy" });
    if (p.errors.length) throw Error(p.errors[0].message);
    rows = p.data;
  }
  let heads = rows.shift().map((h) => columns[titles.indexOf(h)] || h);
  return rows.map((r) =>
    Object.fromEntries(heads.map((k, i) => [k, r[i] ?? ""])),
  );
}
export async function save(rows, name, ext) {
  let data: any;
  if (ext === "xlsx") {
    const { Workbook } = await import("exceljs"),
      wb = new Workbook(),
      s = wb.addWorksheet("WordFlow");
    s.addRow(columns);
    rows.forEach((w) => s.addRow(columns.map((k) => w[k] || "")));
    data = await wb.xlsx.writeBuffer();
  } else
    data =
      ext === "json"
        ? JSON.stringify(rows, null, 2)
        : "\ufeff" +
          Papa.unparse(rows, {
            escapeFormulae: true,
            columns: name === "词库" ? columns : undefined,
          });
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = name + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
