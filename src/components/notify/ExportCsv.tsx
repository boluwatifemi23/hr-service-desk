"use client";
import { useState } from "react";
import { Download } from "lucide-react";

/** Downloads the rows on screen as a real .xlsx file (Microsoft Excel). */
export function ExportCsv({ rows, name, label = "Export to Excel" }: { rows: string[][]; name: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const { default: writeExcelFile } = await import("write-excel-file/browser");
      const [head, ...body] = rows;
      const data = [head.map((h) => ({ value: h, fontWeight: "bold" as const, backgroundColor: "#0B3832", color: "#FFFFFF" })), ...body.map((r) => r.map((c) => ({ value: c })))];
      await writeExcelFile(data, { columns: head.map((h, i) => ({ width: Math.min(60, Math.max(h.length, ...body.map((r) => String(r[i] ?? "").length)) + 2) })), stickyRowsCount: 1 }).toFile(name.endsWith(".xlsx") ? name : name.replace(/\.\w+$/, "") + ".xlsx");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button onClick={go} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold transition hover:border-pine-300 disabled:opacity-60">
      <Download size={16} /> {busy ? "Preparing…" : label}
    </button>
  );
}
