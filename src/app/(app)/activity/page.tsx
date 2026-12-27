import Link from "next/link";
import { Search } from "lucide-react";
import { ActivityChart } from "@/components/charts";
import { Feed } from "@/components/Feed";
import { CountUp, Reveal } from "@/components/motion";
import { ExportCsv } from "@/components/notify/ExportCsv";
import { Card, CardHead, PageTitle } from "@/components/ui";
import { getActivity, RULE_LABEL } from "@/lib/data";
import { fmtDay } from "@/lib/time";

export const metadata = { title: "Automation log" };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ rule?: string; day?: string; q?: string }> }) {
  const { rule, day, q } = await searchParams;
  const a = await getActivity({ rule, day, q });
  const href = (x: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ rule, day, q, ...x }).filter(([, v]) => v) as [string, string][]).toString();
  const days = [...new Set(a.list.map((x) => x.at.slice(0, 10)))];
  const recentDays = a.days.slice(-6).reverse();
  const hoursSaved = Math.round(a.total * 6 / 60); // about 6 minutes of HR time per automated chase, post or update

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow="Every action the system took, with who, what and when" title="Automation log">
        <ExportCsv name={`automation-log-${a.now.slice(0, 10)}.xlsx`} rows={[["When", "Rule", "What happened", "Request"], ...a.list.map((x) => [x.at.replace("T", " "), RULE_LABEL[x.rule] ?? x.rule, `System ${x.message}`, x.requestId ?? ""])]} />
      </PageTitle>

      <div className="grid gap-4 sm:grid-cols-3">
        {[[a.total, "automated actions logged"], [a.counts.find((c) => c.rule === "remind")?.n ?? 0, "reminders HR didn't have to send"], [hoursSaved, "hours of chasing saved (est. 6 min each)"]].map(([n, l], i) => (
          <Card key={String(l)} className={`p-5 ${i === 0 ? "!border-pine-800 !bg-pine-800 text-white" : ""}`}>
            <p className="font-display text-4xl font-semibold tabular"><CountUp value={Number(n)} /></p>
            <p className={`mt-1 text-sm ${i === 0 ? "text-pine-100" : "text-muted"}`}>{l}</p>
          </Card>
        ))}
      </div>

      <Reveal>
        <Card>
          <CardHead title="Automations per day" sub="Stacked by rule; press +1 working day and watch a new bar appear" />
          <div className="p-4 sm:p-6"><ActivityChart perDay={a.perDay} rules={a.counts} /></div>
        </Card>
      </Reveal>

      <div className="flex flex-col gap-3">
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Rule">
          <Link href={href({ rule: undefined })} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${!rule ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>All rules · {a.total}</Link>
          {a.counts.map((c) => (
            <Link key={c.rule} href={href({ rule: c.rule })} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${rule === c.rule ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{c.label} · {c.n}</Link>
          ))}
        </nav>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Day">
            <Link href={href({ day: undefined })} className={`min-h-9 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm ${!day ? "border-saffron-400 bg-saffron-100 font-semibold" : "border-line bg-white"}`}>Any day</Link>
            {recentDays.map((d) => (
              <Link key={d} href={href({ day: d })} className={`min-h-9 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm ${day === d ? "border-saffron-400 bg-saffron-100 font-semibold" : "border-line bg-white"}`}>{d === a.now.slice(0, 10) ? "Today" : fmtDay(d + "T09:00")}</Link>
            ))}
          </nav>
          <form className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 md:w-80">
            {rule && <input type="hidden" name="rule" value={rule} />}
            {day && <input type="hidden" name="day" value={day} />}
            <Search size={16} className="text-muted" />
            <input name="q" defaultValue={q} placeholder="Search name or request ID" aria-label="Search the log" className="min-h-11 w-full bg-transparent text-sm outline-none" />
          </form>
        </div>
      </div>

      {days.map((d) => (
        <section key={d}>
          <h2 className="sticky top-[73px] z-10 -mx-1 mb-2 bg-paper/90 px-1 py-1 text-sm font-semibold text-muted backdrop-blur">{d === a.now.slice(0, 10) ? "Today" : fmtDay(d + "T09:00")} · {a.list.filter((x) => x.at.startsWith(d)).length}</h2>
          <Card className="px-3 py-1"><Feed items={a.list.filter((x) => x.at.startsWith(d))} now={a.now} /></Card>
        </section>
      ))}
      {!a.list.length && <Card className="p-10 text-center text-muted">Nothing matches these filters.</Card>}
    </div>
  );
}
