import Link from "next/link";
import { ArrowRight, Banknote, CalendarDays, Cake, FileText, PartyPopper, Receipt, Sparkles } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Tracker } from "@/components/Tracker";
import { Avatar, Card, StatusBadge } from "@/components/ui";
import { getEssHome, getMyRequests } from "@/lib/data";
import { getBalances } from "@/lib/leave";
import { fmtDay, waitingLabel } from "@/lib/time";
import { getViewer } from "@/lib/viewer";
import { getCalendar, getShoutouts, getSurveys, hasAnswered } from "@/lib/culture";

export const metadata = { title: "Home" };
const STEP: Record<string, string> = { manager: "Manager", hr: "HR", payroll: "Payroll" };
const QUICK = [
  { label: "Request leave", type: "Annual leave", icon: CalendarDays, tone: "bg-pine-800 text-white", iconTone: "bg-saffron-400 text-pine-950" },
  { label: "Get a letter", type: "Employment letter", icon: FileText, tone: "bg-white", iconTone: "bg-pine-50 text-pine-700" },
  { label: "Bank letter", type: "Bank letter", icon: Banknote, tone: "bg-white", iconTone: "bg-pine-50 text-pine-700" },
  { label: "Payslip query", type: "Payslip query", icon: Receipt, tone: "bg-white", iconTone: "bg-pine-50 text-pine-700" },
];

export default async function EssHome() {
  const viewer = await getViewer();
  const [{ now, me, manager, celebrations }, { list }, balances] = await Promise.all([getEssHome(viewer), getMyRequests(viewer), getBalances(viewer.id)]);
  const open = list.filter((r) => !["done", "rejected"].includes(r.stage));
  const [cal, shouts, surveys] = await Promise.all([getCalendar(now.slice(0, 7)), getShoutouts(10), getSurveys()]);
  const nextEvent = cal.find((c) => c.date >= now.slice(0, 10) && !["birthday", "anniversary", "joiner", "interview"].includes(c.kind));
  const featured = shouts.find((s) => s.featured);
  const pulse = surveys.find((s) => s.status === "open");
  const pulseTodo = pulse && !(await hasAnswered(pulse.id, viewer.id)) ? pulse : null;
  const hour = Number(now.slice(11, 13));
  const isBirthday = me.birthday === now.slice(5, 10);

  return (
    <div className="flex flex-col gap-7">
      <section className="grain relative overflow-hidden rounded-[28px] bg-pine-900 p-6 text-white sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-saffron-400/30 blur-3xl" />
        <p className="text-sm text-pine-200">{fmtDay(now)} · {me.title}</p>
        <h1 className="mt-1 font-display text-[clamp(2rem,6vw,3.25rem)] font-semibold leading-[1.02] tracking-tight">
          {isBirthday ? <>Happy birthday, {me.name.split(" ")[0]}! <PartyPopper className="inline text-saffron-400" size={36} /></> : <>{hour < 12 ? "Good morning" : "Good afternoon"}, {me.name.split(" ")[0]}</>}
        </h1>
        <p className="mt-2 max-w-md text-pine-100/80">{open.length ? `${open.length} of your requests ${open.length === 1 ? "is" : "are"} moving. You'll hear from us at each step.` : "Nothing pending. Anything you need from HR starts here."}</p>
        {manager && <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-sm"><Avatar name={manager.name} size={26} />Your manager: {manager.name}</p>}
      </section>

      {pulseTodo && (
        <Link href={`/ess/pulse/${pulseTodo.id}`} className="flex items-center gap-4 rounded-3xl bg-saffron-400 p-5 text-pine-950 transition hover:-translate-y-0.5">
          <span className="text-3xl">📊</span>
          <span className="min-w-0 flex-1"><span className="block font-display text-lg font-semibold">{pulseTodo.title}: 1 minute, anonymous</span><span className="block text-sm">Tell us how things are going.</span></span>
          <ArrowRight className="shrink-0" />
        </Link>
      )}
      {featured && (
        <Link href="/ess/culture" className="flex items-center gap-4 rounded-3xl border border-line bg-white p-5 transition hover:shadow-lg">
          <span className="text-3xl">🏆</span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-semibold uppercase tracking-wide text-saffron-700">Shout-out of the week</span><span className="block font-semibold">{featured.to}: {featured.value}</span><span className="line-clamp-1 block text-sm text-muted">“{featured.message}”</span></span>
          <ArrowRight className="shrink-0 text-muted" />
        </Link>
      )}

      <section>
        <h2 className="font-display text-xl font-semibold">What do you need?</h2>
        <Stagger className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUICK.map((q) => (
            <StaggerItem key={q.label}>
              <Link href={`/ess/new?type=${encodeURIComponent(q.type)}`} className={`group flex h-full flex-col justify-between gap-6 rounded-3xl border border-line p-4 transition hover:-translate-y-1 hover:shadow-xl ${q.tone}`}>
                <span className={`grid h-11 w-11 place-items-center rounded-2xl transition group-hover:-rotate-6 ${q.iconTone}`}><q.icon size={20} /></span>
                <span className="flex items-center justify-between font-semibold">{q.label}<ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
        <Link href="/ess/new" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-pine-700 hover:underline">All 8 request types <ArrowRight size={14} /></Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold">In progress</h2>
            <Link href="/ess/requests" className="text-sm font-semibold text-pine-700 hover:underline">See all</Link>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {open.slice(0, 3).map((r, i) => {
              const labels = ["Sent", ...r.steps.map((s) => STEP[s]), r.type.includes("letter") ? "Letter sent" : "Done"];
              const current = r.stage === "submitted" ? 0 : r.steps.indexOf(r.stage) + 1;
              return (
                <Reveal key={r.id} delay={i * 0.06}>
                  <Link href={`/ess/requests/${r.id}`} className="block rounded-3xl border border-line bg-white p-5 transition hover:shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                      <div><p className="font-semibold">{r.title}</p><p className="text-sm text-muted">With {r.assignee || "HR"} · {waitingLabel(r.waited)}</p></div>
                      <StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} />
                    </div>
                    <Tracker labels={labels} current={current} />
                  </Link>
                </Reveal>
              );
            })}
            {!open.length && <Card className="grid place-items-center gap-2 p-8 text-center text-muted"><Sparkles className="text-saffron-500" />All clear. New requests show up here.</Card>}
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section>
            <h2 className="font-display text-xl font-semibold">Your leave</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {balances.map((b) => (
                <Card key={b.type} className="p-4">
                  <p className="font-display text-3xl font-semibold tabular">{b.left}<span className="text-base font-normal text-muted">/{b.entitled}</span></p>
                  <p className="text-sm text-muted">{b.type.replace(" leave", "")} days left</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100"><div className={`h-full rounded-full ${b.type.startsWith("Annual") ? "bg-pine-700" : "bg-saffron-400"}`} style={{ width: `${(b.left / b.entitled) * 100}%` }} /></div>
                </Card>
              ))}
            </div>
          </section>
          <section>
            <h2 className="font-display text-xl font-semibold">This week at Northwind</h2>
            <Card className="mt-3 divide-y divide-line overflow-hidden">
              {celebrations.slice(0, 4).map((c) => (
                <div key={c.name + c.what} className={`flex items-center gap-3 p-4 ${c.when === "Today" ? "bg-saffron-50" : ""}`}>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${c.what === "Birthday" ? "bg-saffron-400 text-pine-950" : "bg-pine-800 text-saffron-300"}`}><Cake size={18} /></span>
                  <div className="min-w-0 flex-1"><p className="font-semibold">{c.name}</p><p className="text-sm text-muted">{c.what}</p></div>
                  <span className="text-sm font-semibold text-muted">{c.when}</span>
                </div>
              ))}
              {nextEvent && (
                <Link href="/ess/culture" className="flex items-center gap-3 p-4 hover:bg-paper">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700"><PartyPopper size={18} /></span>
                  <div><p className="font-semibold">{nextEvent.title}</p><p className="text-sm text-muted">{fmtDay(nextEvent.date + "T09:00")}, {nextEvent.time} · {nextEvent.place}</p></div>
                </Link>
              )}
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
