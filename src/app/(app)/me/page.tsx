import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Tracker } from "@/components/Tracker";
import { Card, StatusBadge } from "@/components/ui";
import { getMyRequests } from "@/lib/data";
import { getBalances } from "@/lib/leave";
import { fmtDay, fmtTime, waitingLabel } from "@/lib/time";
import { getViewer } from "@/lib/viewer";
import { redirect } from "next/navigation";

export const metadata = { title: "My requests" };
const STEP: Record<string, string> = { manager: "Manager", hr: "HR", payroll: "Payroll" };
const TABS = [["all", "All"], ["open", "In progress"], ["closed", "Closed"]] as const;

export default async function Me({ searchParams }: { searchParams: Promise<{ f?: string; new?: string }> }) {
  const viewer = await getViewer();
  if (viewer.role === "head_hr") redirect("/dashboard");
  const { f = "all", new: fresh } = await searchParams;
  const { now, list: all } = await getMyRequests(viewer);
  const balances = await getBalances(viewer.id);
  const list = all.filter((r) => (f === "open" ? !["done", "rejected"].includes(r.stage) : f === "closed" ? ["done", "rejected"].includes(r.stage) : true));
  const openCount = all.filter((r) => !["done", "rejected"].includes(r.stage)).length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="grain relative overflow-hidden rounded-3xl bg-pine-900 p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-saffron-400/30 blur-3xl" />
        <p className="text-sm text-pine-200">{fmtDay(now)} · {fmtTime(now)}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Hi {viewer.name.split(" ")[0]}, {openCount ? `${openCount} request${openCount === 1 ? " is" : "s are"} moving` : "nothing is pending"}</h1>
        <p className="mt-2 max-w-md text-pine-100/80">Track every request like a parcel. You get an email and a Teams message at each step.</p>
        <Link href="/requests/new" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-saffron-400 px-5 font-semibold text-pine-950 transition hover:bg-saffron-300">
          <Plus size={18} /> New request
        </Link>
      </div>

      <Stagger className="grid grid-cols-2 gap-3">
        {balances.map((b) => {
          const pct = Math.max(0, (b.left / b.entitled) * 100);
          return (
            <StaggerItem key={b.type}>
              <Card className="flex items-center gap-4 p-4">
                <svg viewBox="0 0 44 44" className="h-14 w-14 shrink-0 -rotate-90" aria-hidden>
                  <circle cx="22" cy="22" r="18" fill="none" stroke="#efeee8" strokeWidth="5" />
                  <circle cx="22" cy="22" r="18" fill="none" stroke={b.type.startsWith("Annual") ? "#0b3832" : "#f7ae2a"} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 113} 113`} style={{ transition: "stroke-dasharray 1.2s" }} />
                </svg>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-semibold tabular">{b.left}<span className="text-base font-normal text-muted"> / {b.entitled}</span></p>
                  <p className="text-sm text-muted">{b.type.replace(" leave", "")} days left</p>
                  {b.booked > 0 && <p className="text-xs text-saffron-700">{b.booked} pending approval</p>}
                </div>
              </Card>
            </StaggerItem>
          );
        })}
      </Stagger>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">Your requests</h2>
        <nav className="flex gap-2" aria-label="Filter">
          {TABS.map(([k, l]) => (
            <Link key={k} href={`?f=${k}`} className={`min-h-10 rounded-full border px-4 py-2 text-sm font-semibold ${f === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{l}</Link>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-4">
        {list.map((r, i) => {
          const labels = ["Submitted", ...r.steps.map((s) => STEP[s]), r.type.includes("letter") ? "Letter sent" : "Done"];
          const current = r.stage === "submitted" ? 0 : r.stage === "done" ? labels.length - 1 : r.stage === "rejected" ? Math.min(labels.length - 2, 1 + r.approvals) : r.steps.indexOf(r.stage) + 1;
          return (
            <Reveal key={r.id} delay={Math.min(i, 4) * 0.05}>
              <Link href={`/requests/${r.id}`} className={`block rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${fresh === r.id ? "border-saffron-400 ring-4 ring-saffron-100" : "border-line"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{r.title}</p>
                    <p className="font-mono text-xs text-muted">{r.id} · sent {fmtDay(r.createdAt)}</p>
                  </div>
                  <StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} />
                </div>
                <Tracker labels={labels} current={current} done={r.stage === "done"} rejected={r.stage === "rejected"} />
                <p className="mt-3 flex items-center justify-between gap-2 text-sm text-muted">
                  <span>
                    {r.stage === "rejected" ? <span className="text-danger">{(r.reason ?? "").replace(/^Rejected:?\s*/, "") || "Not approved"}</span>
                      : r.stage === "done" ? `Closed ${fmtDay(r.resolvedAt ?? r.createdAt)}`
                      : `With ${r.assignee || "HR"} · ${waitingLabel(r.waited)}${r.escalated ? " · escalated to Head of HR" : r.remindedAt ? " · reminder sent" : ""}`}
                  </span>
                  <ArrowRight size={16} className="shrink-0" />
                </p>
              </Link>
            </Reveal>
          );
        })}
        {list.length === 0 && <Card className="p-10 text-center text-muted">No requests here yet.</Card>}
      </div>
    </div>
  );
}
