"use client";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, CheckCircle2, CornerDownRight, FileText, Siren } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;
const WORDS = ["HR", "that", "chases", "itself."];
const STEPS = [
  { icon: FileText, label: "Chidinma asks for a bank letter", tone: "bg-white text-pine-900" },
  { icon: CornerDownRight, label: "Routed straight to HR, no manager step", tone: "bg-pine-100 text-pine-800" },
  { icon: Bell, label: "Reminder sent after 2 working days", tone: "bg-saffron-100 text-saffron-700" },
  { icon: Siren, label: "Escalated to Head of HR at day 3", tone: "bg-red-50 text-red-700" },
  { icon: CheckCircle2, label: "Approved. Letter PDF emailed.", tone: "bg-saffron-400 text-pine-950" },
];

function LiveCard() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % STEPS.length), 1800);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <div className="relative rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-xl sm:p-6">
      <div className="flex items-center justify-between text-sm text-pine-100/80">
        <span className="font-mono">HR-2027-0142</span>
        <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-saffron-400 animate-pulse-dot" />Live</span>
      </div>
      <div className="mt-4 flex gap-1.5">
        {STEPS.map((_, k) => (
          <div key={k} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full bg-saffron-400" initial={false} animate={{ width: k <= i ? "100%" : "0%" }} transition={{ duration: 0.6, ease }} />
          </div>
        ))}
      </div>
      <div className="relative mt-5 h-[220px] overflow-hidden">
        <AnimatePresence initial={false}>
          {STEPS.slice(0, i + 1).reverse().slice(0, 4).map((s, k) => (
            <motion.div
              key={s.label}
              layout
              initial={{ opacity: 0, y: -40, scale: 0.9 }}
              animate={{ opacity: 1 - k * 0.22, y: k * 54, scale: 1 - k * 0.04 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className={`absolute inset-x-0 top-0 flex items-center gap-3 rounded-2xl px-4 py-3.5 font-medium shadow-xl ${s.tone}`}
              style={{ zIndex: 10 - k }}
            >
              <s.icon size={19} className="shrink-0" />
              <span className="truncate">{s.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function Hero() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const rx = useTransform(sy, [-0.5, 0.5], [6, -6]);
  const ry = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const blobX = useTransform(sx, [-0.5, 0.5], [-60, 60]);
  const blobY = useTransform(sy, [-0.5, 0.5], [-40, 40]);

  return (
    <section
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5); }}
      className="grain relative isolate overflow-hidden bg-pine-900 text-white"
    >
      <motion.div style={{ x: blobX, y: blobY }} className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[620px] w-[620px] rounded-full bg-saffron-400/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-60 -left-40 -z-10 h-[520px] w-[520px] rounded-full bg-pine-500/40 blur-[120px]" />

      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <span className="flex items-center gap-2.5 font-display text-lg font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-saffron-400 text-pine-950">N</span>HR Service Desk</span>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 px-4 text-sm font-semibold transition hover:bg-white hover:text-pine-900">Open demo <ArrowRight size={16} /></Link>
      </header>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-10 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:pb-32 lg:pt-16">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-pine-100">
            <span className="h-1.5 w-1.5 rounded-full bg-saffron-400" /> Built on tools HR already pays for
          </motion.p>
          <h1 className="mt-6 font-display text-[clamp(3rem,9vw,7.5rem)] font-semibold leading-[0.92] tracking-[-0.04em]">
            {WORDS.map((w, i) => (
              <span key={w} className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span className={`inline-block ${i === 2 ? "text-saffron-400" : ""}`} initial={{ y: "110%", rotate: 6 }} animate={{ y: 0, rotate: 0 }} transition={{ duration: 1, delay: 0.15 + i * 0.12, ease }}>
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>
          <svg viewBox="0 0 420 24" className="-mt-2 h-5 w-[min(70%,420px)] text-saffron-400" aria-hidden>
            <motion.path d="M4 18 C 90 4, 200 4, 416 14" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 0.9, ease }} />
          </svg>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.8 }} className="mt-6 max-w-xl text-lg leading-relaxed text-pine-100/85 sm:text-xl">
            Leave, letters, record updates and onboarding in one place. Requests route themselves, approvers get reminded, late ones escalate, and birthdays get celebrated, without anyone keeping a spreadsheet.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 1 }} className="mt-9 flex flex-wrap gap-3">
            <Link href="/dashboard" className="group inline-flex min-h-13 items-center gap-2 rounded-2xl bg-saffron-400 px-6 py-3.5 text-base font-semibold text-pine-950 transition hover:bg-saffron-300">
              Try the live demo <ArrowRight size={18} className="transition group-hover:translate-x-1" />
            </Link>
            <a href="#how" className="inline-flex min-h-13 items-center rounded-2xl border border-white/20 px-6 py-3.5 font-semibold transition hover:bg-white/10">See how it works</a>
          </motion.div>
        </div>

        <motion.div style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.5, ease }}>
          <LiveCard />
        </motion.div>
      </div>
    </section>
  );
}
