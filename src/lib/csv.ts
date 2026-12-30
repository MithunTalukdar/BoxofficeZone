// Shared CSV export used by every admin report/table with a "Download CSV"
// button — extracted from AdminTransactionsPanel's original toCsv()/Blob/
// <a download> flow so there's one implementation instead of one per panel.

export function csvFormulaSafe(raw: string): string {
  return /^[=@\t\r]/.test(raw) || (/^[+-]/.test(raw) && !/^[+-]\$?[\d.,\s]+$/.test(raw))
    ? `'${raw}`
    : raw;
}

export function toCsv<T>(rows: T[], columns: { header: string; value: (row: T) => string | number }[]): string {
  const header = columns.map(c => c.header);
  const lines = rows.map(row =>
    columns
      .map(c => `"${csvFormulaSafe(String(c.value(row))).replace(/"/g, '""')}"`)
      .join(",")
  );
  return [header.join(","), ...lines].join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
