"use client";
import { Download } from "lucide-react";

/** Downloads the rows on screen as a CSV that opens in Excel. */
export function ExportCsv({ rows, name }: { rows: string[][]; name: string }) {
  const go = () => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <button onClick={go} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold transition hover:border-pine-300">
      <Download size={16} /> Export to Excel
    </button>
  );
}
