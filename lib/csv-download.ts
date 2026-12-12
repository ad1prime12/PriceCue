import Papa from "papaparse";

type Cell = string | number | null;

export function downloadCsv(filename: string, fields: string[], data: Cell[][]) {
  const csv = Papa.unparse({fields,data},{escapeFormulae:/^[\s\uFEFF]*[=+@\t\r\n-]/u});
  const blob = new Blob(["\uFEFF",csv,"\r\n"],{type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
