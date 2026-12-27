import Link from "next/link";
import { ArrowRight, ArrowUpRight, Cake, Clock, FileWarning, Inbox, Siren } from "lucide-react";
import { MixDoughnut, ResolveTrend, StageBars } from "@/components/charts";
import { Feed } from "@/components/Feed";
import { Bar, CountUp, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Avatar, Badge, Card, CardHead, PageTitle, StatusBadge } from "@/components/ui";
import { getDashboard } from "@/lib/data";
import { requireRole } from "@/lib/viewer";
import { fmtDay, fmtTime, monthLabel, waitingLabel } from "@/lib/time";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const viewer = await requireRole("hr_admin", "head_hr");
  const d = await getDashboard();
  const hour = Number(d.now.slice(11, 13));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = d.weeks.find((w) => w.avg > 0)?.avg ?? 0;
  const last = d.weeks.at(-1)?.avg ?? 0;
  const faster = first ? Math.round(((first - last) / first) * 100) : 0;

  const kpis = [
    { label: "Open requests", value: d.kpis.open, icon: Inbox, note: `${d.stages.find((s) => s.stage === "With HR")?.count ?? 0} with HR`, tone: "pine" },
    { label: "Overdue", value: d.kpis.overdue, icon: Siren, note: "Escalated to Head of HR", tone: "danger" },
    { label: "Avg days to resolve", value: d.kpis.avgDays, decimals: 1, icon: Clock, note: `${d.kpis.resolvedMonth} closed in 30 days`, tone: "pine" },
    { label: "Missing documents", value: d.kpis.missingDocs, icon: FileWarning, note: "Chased automatically", tone: "saffron" },
  ] as const;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow={`${fmtDay(d.now)} · ${fmtTime(d.now)}`} title={`${greet}, ${viewer.name.split(" ")[0]}`}>
        <div className="flex flex-wrap gap-2">
          <Link href="/approvals" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-saffron-400 px-4 font-semibold text-pine-950 transition hover:bg-saffron-300">
            Review approvals <ArrowRight size={16} />
          </Link>
        </div>
      </PageTitle>

      {/* KPI band */}
      <div data-tour="kpis"><Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <StaggerItem key={k.label}>
            <Card className={`group relative h-full overflow-hidden p-4 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-5 ${i === 0 ? "!border-pine-800 !bg-pine-800 text-white" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <p className={`text-sm ${i === 0 ? "text-pine-100" : "text-muted"}`}>{k.label}</p>
                <k.icon size={18} className={i === 0 ? "text-saffron-300" : k.tone === "danger" ? "text-danger" : k.tone === "saffron" ? "text-saffron-700" : "text-pine-600"} />
              </div>
              <p className="mt-3 font-display text-4xl font-semibold tabular sm:text-5xl">
                <CountUp value={k.value} decimals={"decimals" in k ? k.decimals : 0} />
              </p>
              <p className={`mt-1 text-xs sm:text-sm ${i === 0 ? "text-pine-200" : "text-muted"}`}>{k.note}</p>
              {i === 0 && <span className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-saffron-400/20 blur-2xl transition group-hover:scale-125" />}
            </Card>
          </StaggerItem>
        ))}
      </Stagger></div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <Card>
            <CardHead title="Requests need you" sub="Escalated first, then longest waiting" action={<Link href="/approvals" className="inline-flex items-center gap-1 text-sm font-semibold text-pine-700 hover:underline">Open inbox <ArrowUpRight size={15} /></Link>} />
            <ul className="mt-3 divide-y divide-line">
              {d.queue.map((q) => (
                <li key={q.id}>
                  <Link href={`/approvals?id=${q.id}`} className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 px-5 py-3.5 transition hover:bg-pine-50/60 sm:grid-cols-[auto_1fr_auto_auto] sm:px-6">
                    <Avatar name={q.requester} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{q.title}</p>
                      <p className="truncate text-sm text-muted">{q.requester} · {q.dept} · <span className="font-mono text-xs">{q.id}</span></p>
                    </div>
                    <div className="col-start-2 sm:col-start-auto"><StatusBadge stage={q.stage} escalated={q.escalated} reminded={!!q.remindedAt} /></div>
                    <p className="col-start-2 text-sm text-muted sm:col-start-auto sm:w-32 sm:text-right">{waitingLabel(q.waited)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
        <Reveal delay={0.1}>
          <Card className="h-full">
            <CardHead title="What the system did" sub="Automations run every working morning" action={<span className="flex items-center gap-3"><span className="inline-flex items-center gap-2 text-xs font-semibold text-saffron-700"><span className="h-2 w-2 rounded-full bg-saffron-500 animate-pulse-dot" />Live</span><Link href="/activity" className="text-sm font-semibold text-pine-700 hover:underline">Full log</Link></span>} />
            <div className="px-3 pb-3 pt-2 sm:px-4"><Feed items={d.feed} now={d.now} /></div>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-[1.4fr_1fr_1fr]">
        <Reveal className="lg:col-span-2 2xl:col-span-1">
          <Card className="h-full">
            <CardHead title="Faster every week" sub={faster > 0 ? `Average resolve time is ${faster}% lower than 8 weeks ago` : "Requests closed and days to resolve"} />
            <div className="p-4 sm:p-6"><ResolveTrend weeks={d.weeks} /></div>
          </Card>
        </Reveal>
        <Reveal delay={0.05}>
          <Card className="h-full">
            <CardHead title="Where requests sit" sub={`${d.kpis.open} open right now`} />
            <div className="p-4 sm:p-6"><StageBars stages={d.stages} /></div>
          </Card>
        </Reveal>
        <Reveal delay={0.1}>
          <Card className="h-full">
            <CardHead title="What people ask for" sub="Last 30 days" />
            <div className="p-4 sm:p-6"><MixDoughnut mix={d.mix} /></div>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <Card className="h-full">
            <CardHead title="New hires" sub="Onboarding checklist progress" />
            <ul className="flex flex-col gap-4 p-5 sm:p-6">
              {d.newHires.map((n, i) => (
                <li key={n.id} className="flex items-center gap-3">
                  <Avatar name={n.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="font-semibold">{n.name} <span className="font-normal text-muted">· {n.title}</span></p>
                      <p className="text-sm text-muted">{n.startDate > d.now ? "Starts" : "Started"} {monthLabel(n.startDate + "T09:00")}</p>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1"><Bar pct={n.onboardingPct} delay={i * 0.12} className={n.onboardingPct < 30 ? "bg-saffron-400" : "bg-pine-600"} /></div>
                      <span className="w-10 text-right text-sm font-semibold tabular">{n.onboardingPct}%</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
        <Reveal delay={0.08}>
          <Card className="h-full overflow-hidden">
            <CardHead title="Celebrations" sub="Posted to Teams automatically on the day" />
            <ul className="flex flex-col gap-2 p-5 sm:p-6">
              {d.celebrations.map((c) => (
                <li key={c.name + c.what} className={`flex items-center gap-3 rounded-xl p-3 ${c.when === "Today" ? "bg-saffron-50 ring-1 ring-saffron-200" : ""}`}>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${c.what === "Birthday" ? "bg-saffron-400 text-pine-950" : "bg-pine-800 text-saffron-300"}`}><Cake size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-sm text-muted">{c.what}</p>
                  </div>
                  <Badge tone={c.when === "Today" ? "saffron" : "neutral"}>{c.when}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
