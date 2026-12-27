"use client";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { Bell, CalendarHeart, CheckCircle2, CornerDownRight, FileText, Siren } from "lucide-react";

const STEPS = [
  { icon: FileText, t: "Staff ask once", d: "A short form on any phone. The right documents are asked for up front, so nobody emails back and forth." },
  { icon: CornerDownRight, t: "It goes to the right person", d: "Leave goes to the line manager, then HR. Letters skip the manager. Payslip queries go to payroll." },
  { icon: Bell, t: "Nobody has to chase", d: "After two working days the approver gets a reminder by email and Teams. Weekends and public holidays don't count." },
  { icon: Siren, t: "Late requests escalate", d: "At day three it moves up to the Head of HR, with the full history, so nothing quietly dies in an inbox." },
  { icon: CheckCircle2, t: "Done means done", d: "Approve and the letter PDF is generated and emailed. The requester sees every step, like tracking a parcel." },
  { icon: CalendarHeart, t: "And the fun stuff runs too", d: "Birthdays, work anniversaries and the culture calendar post themselves, so HR can spend time on people." },
];

export function Story() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const height = useTransform(progress, [0, 1], ["0%", "100%"]);
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(STEPS.length - 1, Math.floor(v * STEPS.length))));
  const S = STEPS[active];

  return (
    <section id="how" ref={ref} className="relative bg-paper" style={{ height: `${STEPS.length * 70}vh` }}>
      <div className="sticky top-0 flex min-h-dvh items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-saffron-700">How a request moves</p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-6xl">From “please” to “done” without a single follow-up.</h2>
            <ol className="relative mt-10 hidden flex-col gap-4 pl-8 sm:flex">
              <li aria-hidden className="absolute bottom-2 left-[11px] top-2 w-0.5 rounded bg-line" />
              <motion.li aria-hidden style={{ height }} className="absolute left-[11px] top-2 w-0.5 rounded bg-saffron-500" />
              {STEPS.map((s, i) => (
                <li key={s.t} className="relative">
                  <span className={`absolute -left-8 top-0.5 grid h-6 w-6 place-items-center rounded-full border-2 transition-colors duration-300 ${i <= active ? "border-saffron-500 bg-saffron-400" : "border-line bg-paper"}`} />
                  <p className={`font-display text-lg font-semibold transition-colors duration-300 ${i === active ? "text-ink" : "text-muted"}`}>{s.t}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative grid place-items-center">
            <motion.div key={active} initial={{ opacity: 0, y: 40, rotate: -2, scale: 0.94 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 180, damping: 20 }} className="relative w-full max-w-lg rounded-[28px] bg-pine-900 p-8 text-white shadow-2xl shadow-pine-900/30 sm:p-10">
              <span aria-hidden data-n={String(active + 1).padStart(2, "0")} className="font-display text-[120px] font-bold leading-none text-white/5 before:content-[attr(data-n)] sm:text-[160px]" />
              <span className="absolute right-8 top-8 grid h-16 w-16 place-items-center rounded-2xl bg-saffron-400 text-pine-950 sm:h-20 sm:w-20"><S.icon size={34} /></span>
              <h3 className="-mt-10 font-display text-3xl font-semibold sm:text-4xl">{S.t}</h3>
              <p className="mt-4 text-lg leading-relaxed text-pine-100/85">{S.d}</p>
              <div className="mt-8 h-1.5 overflow-hidden rounded-full bg-white/10"><motion.div style={{ width: height }} className="h-full bg-saffron-400" /></div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
