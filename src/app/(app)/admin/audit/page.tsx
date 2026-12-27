import Link from "next/link";
import { desc } from "drizzle-orm";
import { Search } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion";
import { ExportCsv } from "@/components/notify/ExportCsv";
import { Avatar, Badge, Card } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { fmtWhen } from "@/lib/time";

export const metadata = { title: "Settings · Audit log" };
const AREAS: Record<string, string> = { approvals: "Approvals", settings: "Settings", users: "Users", imports: "Imports", documents: "Documents", microsoft365: "Microsoft 365" };
const TONE: Record<string, "pine" | "saffron" | "danger" | "neutral"> = { approvals: "pine", settings: "saffron", users: "neutral", imports: "saffron", documents: "pine", microsoft365: "neutral" };

export default async function Audit({ searchParams }: { searchParams: Promise<{ a?: string; q?: string }> }) {
  const { a = "all", q = "" } = await searchParams;
  const [all, now] = await Promise.all([db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.at), desc(schema.auditLog.id)).all(), getNow()]);
  const rows = all.filter((r) => (a === "all" || r.area === a) && (!q || `${r.actorName} ${r.action} ${r.detail}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <Card className="p-5 md:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div><h2 className="font-display text-xl font-semibold">Audit log</h2><p className="text-sm text-muted">Who changed what, and when. Entries can&apos;t be edited or deleted.</p></div>
        <ExportCsv name={`audit-log-${now.slice(0, 10)}.xlsx`} rows={[["When", "Who", "Area", "What", "Detail"], ...rows.map((r) => [r.at.replace("T", " "), r.actorName, AREAS[r.area] ?? r.area, r.action, r.detail])]} />
      </div>
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="flex gap-2 overflow-x-auto" aria-label="Filter by area">
          {[["all", "Everything"], ...Object.entries(AREAS)].map(([k, l]) => <Link key={k} href={`?a=${k}${q ? `&q=${q}` : ""}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${a === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{l}</Link>)}
        </nav>
        <form className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 md:w-72"><input type="hidden" name="a" value={a} /><Search size={16} className="text-muted" /><input name="q" defaultValue={q} placeholder="Search the log" aria-label="Search the log" className="min-h-11 w-full bg-transparent text-sm outline-none" /></form>
      </div>
      <Stagger className="mt-4 divide-y divide-line">
        {rows.map((r) => (
          <StaggerItem key={r.id}>
            <div className="flex gap-3 py-3">
              <Avatar name={r.actorName} size={34} />
              <div className="min-w-0 flex-1">
                <p className="text-sm"><b>{r.actorName}</b> {r.action.charAt(0).toLowerCase() + r.action.slice(1)} <Badge tone={TONE[r.area]}>{AREAS[r.area] ?? r.area}</Badge></p>
                <p className="mt-0.5 break-words text-sm text-muted">{r.detail}</p>
              </div>
              <time className="shrink-0 text-xs text-muted">{fmtWhen(r.at, now)}</time>
            </div>
          </StaggerItem>
        ))}
        {!rows.length && <p className="py-10 text-center text-muted">Nothing here yet.</p>}
      </Stagger>
    </Card>
  );
}
