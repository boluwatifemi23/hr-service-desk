import Link from "next/link";
import { Search } from "lucide-react";
import { Avatar, Card, PageTitle, StatusBadge } from "@/components/ui";
import { getRequests } from "@/lib/data";
import { fmtDay, waitingLabel } from "@/lib/time";
import { requireRole } from "@/lib/viewer";

export const metadata = { title: "Requests" };
const TABS = [["open", "Open"], ["escalated", "Escalated"], ["closed", "Closed"], ["all", "All"]] as const;

export default async function Requests({ searchParams }: { searchParams: Promise<{ stage?: string; q?: string }> }) {
  const { stage = "open", q = "" } = await searchParams;
  const viewer = await requireRole("hr_admin", "head_hr", "manager");
  const { list } = await getRequests(viewer, { stage, q });

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow={viewer.role === "manager" ? "Your team's requests" : "Every request, in one place"} title={viewer.role === "manager" ? "Team requests" : "Requests"} />
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Status">
          {TABS.map(([k, label]) => (
            <Link key={k} href={`?stage=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${stage === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white hover:border-pine-300"}`}>{label}</Link>
          ))}
        </nav>
        <form className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 md:w-80">
          <input type="hidden" name="stage" value={stage} />
          <Search size={16} className="text-muted" />
          <input name="q" defaultValue={q} placeholder="Search by name, ID or type" className="min-h-11 w-full bg-transparent text-sm outline-none" aria-label="Search requests" />
        </form>
      </div>

      <Card className="overflow-hidden">
        {/* Table on wide screens */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-muted">
              <tr>{["Request", "Requested by", "Status", "With", "Submitted", "Waiting"].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((r) => (
                <tr key={r.id} className="transition hover:bg-pine-50/50">
                  <td className="px-5 py-3"><Link href={`/requests/${r.id}`} className="font-semibold hover:underline">{r.title}</Link><p className="font-mono text-xs text-muted">{r.id}</p></td>
                  <td className="px-5 py-3"><span className="flex items-center gap-2"><Avatar name={r.requester} size={30} />{r.requester}<span className="text-muted">· {r.dept}</span></span></td>
                  <td className="px-5 py-3"><StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} /></td>
                  <td className="px-5 py-3 text-muted">{r.assignee || "—"}</td>
                  <td className="px-5 py-3 text-muted">{fmtDay(r.createdAt)}</td>
                  <td className="px-5 py-3 text-muted">{r.waited ? waitingLabel(r.waited) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Cards on phones */}
        <ul className="divide-y divide-line md:hidden">
          {list.map((r) => (
            <li key={r.id}>
              <Link href={`/requests/${r.id}`} className="flex gap-3 p-4">
                <Avatar name={r.requester} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-sm text-muted">{r.requester} · <span className="font-mono text-xs">{r.id}</span></p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted"><StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} />{r.waited ? `waiting ${waitingLabel(r.waited)}` : fmtDay(r.createdAt)}</div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className="p-10 text-center text-muted">No requests match.</p>}
      </Card>
    </div>
  );
}
