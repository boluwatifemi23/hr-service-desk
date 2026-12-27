import Link from "next/link";
import { ArrowRight, CalendarHeart, FileSpreadsheet, Mail, MessagesSquare, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { Hero } from "@/components/landing/Hero";
import { Story } from "@/components/landing/Story";
import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/motion";

const TICKER = [
  "Reminded Tunde Bakare about leave HR-0151", "Escalated HR-0142 to Folake Adebayo", "Posted Chidinma's birthday in Teams #general",
  "Emailed Zainab her embassy letter", "Asked Segun for his police report", "Booked Funmi's HR induction", "Routed a payslip query to payroll",
  "Imported 12 January hires from Excel",
];
const FEATURES = [
  { icon: Timer, t: "Working-hours clock", d: "Every timer skips weekends and Nigerian public holidays, so reminders are fair.", span: "lg:col-span-2" },
  { icon: Mail, t: "Outlook", d: "Reminders, letters and updates go out from the HR mailbox." },
  { icon: MessagesSquare, t: "Teams", d: "Approval cards and celebration posts land where staff already chat." },
  { icon: FileSpreadsheet, t: "Excel in and out", d: "Import staff lists, export any table for the monthly report." },
  { icon: CalendarHeart, t: "People & Culture", d: "Birthdays, anniversaries, a content calendar and pulse surveys.", span: "lg:col-span-2" },
  { icon: ShieldCheck, t: "Audit log", d: "Who changed what, and when. Sensitive changes need a second check." },
];

export default function Landing() {
  return (
    <main className="overflow-x-clip">
      <Hero />

      <div className="relative overflow-hidden border-y border-pine-800 bg-pine-950 py-4 text-pine-100">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-sm">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-3"><Sparkles size={14} className="text-saffron-400" />{t}</span>
          ))}
        </div>
      </div>

      <Story />

      <section className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal><h2 className="max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-6xl">What changes in the first month</h2></Reveal>
          <Stagger className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-3">
            {[
              { v: 57, s: "%", l: "faster to resolve a request (4.2 → 1.8 days in the demo data)" },
              { v: 0, s: "", l: "follow-up emails HR has to write by hand" },
              { v: 100, s: "%", l: "of birthdays and anniversaries celebrated on the day" },
            ].map((x) => (
              <StaggerItem key={x.l} className="bg-white p-8 sm:p-10">
                <p className="font-display text-7xl font-semibold tracking-tight text-pine-800 sm:text-8xl"><CountUp value={x.v} duration={2} />{x.s}</p>
                <p className="mt-3 text-muted">{x.l}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="bg-paper py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal><h2 className="max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-6xl">Works with Microsoft 365. No new licences.</h2></Reveal>
          <Stagger className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <StaggerItem key={f.t} className={f.span ?? ""}>
                <div className="group h-full rounded-3xl border border-line bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-pine-800 hover:bg-pine-800 hover:text-white">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-saffron-100 text-saffron-700 transition group-hover:rotate-[-8deg] group-hover:bg-saffron-400 group-hover:text-pine-950"><f.icon size={22} /></span>
                  <h3 className="mt-6 font-display text-xl font-semibold">{f.t}</h3>
                  <p className="mt-2 text-muted transition group-hover:text-pine-100">{f.d}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="grain relative overflow-hidden bg-saffron-400 py-24 text-pine-950 sm:py-32">
        <div className="mx-auto max-w-5xl px-5 text-center sm:px-8">
          <Reveal><h2 className="font-display text-5xl font-semibold tracking-tight sm:text-7xl">Press one button.<br />Watch HR run.</h2></Reveal>
          <Reveal delay={0.1}><p className="mx-auto mt-6 max-w-xl text-lg">In the demo, the clock button moves time forward one working day. Reminders, escalations and birthday posts fire in front of you.</p></Reveal>
          <Reveal delay={0.2}>
            <Link href="/dashboard" className="group mt-10 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-pine-900 px-8 text-lg font-semibold text-white transition hover:bg-pine-800">
              Open the dashboard <ArrowRight className="transition group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="bg-pine-950 px-5 py-10 text-center text-sm text-pine-200/70">
        HR Service Desk · a portfolio project by Gloria Aguedu · demo data, Northwind Group is fictional
      </footer>
    </main>
  );
}
