import Link from "next/link";
import { Search } from "lucide-react";
import { DocChip, RemindButton } from "@/components/DocActions";
import { CountUp } from "@/components/motion";
import { ExportCsv } from "@/components/notify/ExportCsv";
import { Avatar, Card, PageTitle } from "@/components/ui";
import { getDocuments } from "@/lib/data";
import { DOC_LABEL } from "@/lib/notify";

export const metadata = { title: "Documents" };
const KINDS = Object.keys(DOC_LABEL);

export default async function Documents({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const { f = "incomplete", q = "" } = await searchParams;
  const { rows: all } = await getDocuments();
  const rows = all.filter((r) => (f === "incomplete" ? r.pct < 100 : f === "review" ? r.docs.some((d) => d.status === "received") : true)).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()));
  const complete = all.filter((r) => r.pct === 100).length;
  const toVerify = all.reduce((s, r) => s + r.docs.filter((d) => d.status === "received").length, 0);
  const missing = all.reduce((s, r) => s + r.docs.filter((d) => d.status === "missing").length, 0);
  const tabs = [["incomplete", "Incomplete"], ["review", `To verify · ${toVerify}`], ["all", "Everyone"]];

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow="A staff file is complete only when every document is received and verified" title="Staff documents">
        <ExportCsv name="staff-documents.xlsx" rows={[["Name", "Department", ...KINDS.map((k) => DOC_LABEL[k]), "Complete %"], ...all.map((r) => [r.name, r.dept, ...KINDS.map((k) => r.docs.find((d) => d.kind === k)?.status ?? ""), String(r.pct)])]} />
      </PageTitle>
      <div className="grid gap-4 sm:grid-cols-3">
        {[[Math.round((complete / all.length) * 100), "% of files complete", "!border-pine-800 !bg-pine-800 text-white"], [toVerify, "uploads waiting for you to verify", ""], [missing, "documents still missing", ""]].map(([n, l, c]) => (
          <Card key={String(l)} className={`p-5 ${c}`}><p className="font-display text-4xl font-semibold tabular"><CountUp value={Number(n)} /></p><p className={`mt-1 text-sm ${c ? "text-pine-100" : "text-muted"}`}>{l}</p></Card>
        ))}
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="flex gap-2 overflow-x-auto" aria-label="Filter">
          {tabs.map(([k, l]) => <Link key={k} href={`?f=${k}${q ? `&q=${q}` : ""}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${f === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{l}</Link>)}
        </nav>
        <form className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 md:w-72"><input type="hidden" name="f" value={f} /><Search size={16} className="text-muted" /><input name="q" defaultValue={q} placeholder="Search staff" aria-label="Search staff" className="min-h-11 w-full bg-transparent text-sm outline-none" /></form>
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-muted">
        <span className="inline-flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-md bg-pine-700 text-xs font-bold text-white">✓</span>Verified</span>
        <span className="inline-flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-md bg-saffron-400 text-xs font-bold">?</span>Uploaded, click to verify</span>
        <span className="inline-flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-md bg-white text-xs font-bold text-danger ring-1 ring-red-200">!</span>Missing</span>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-paper text-muted"><tr><th className="px-5 py-3 font-medium">Staff member</th>{KINDS.map((k) => <th key={k} className="px-2 py-3 text-center text-xs font-medium">{DOC_LABEL[k]}</th>)}<th className="px-5 py-3 font-medium">File</th><th className="px-5 py-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-paper/60">
                <td className="px-5 py-3"><span className="flex items-center gap-3"><Avatar name={r.name} size={32} /><span><span className="block font-semibold">{r.name}</span><span className="block text-xs text-muted">{r.dept}</span></span></span></td>
                {KINDS.map((k) => { const d = r.docs.find((x) => x.kind === k); return <td key={k} className="px-2 py-3"><div className="grid place-items-center">{d && <DocChip id={d.id} status={d.status} label={DOC_LABEL[k]} />}</div></td>; })}
                <td className="px-5 py-3"><div className="flex items-center gap-2"><div className="h-2 w-20 overflow-hidden rounded-full bg-stone-100"><div className="h-full bg-pine-600" style={{ width: `${r.pct}%` }} /></div><span className="text-xs font-semibold tabular">{r.pct}%</span></div></td>
                <td className="px-5 py-3 text-right"><RemindButton employeeId={r.id} missing={r.docs.filter((d) => d.status === "missing").length} reminded={!!r.lastReminded} toVerify={r.docs.filter((d) => d.status === "received").length} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-10 text-center text-muted">Nothing here. Every file in this view is complete.</p>}
      </Card>
    </div>
  );
}
