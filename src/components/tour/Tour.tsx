"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleHelp, X } from "lucide-react";

type Step = { target?: string; title: string; body: string };

const STEPS: Record<"hr" | "ess", Step[]> = {
  hr: [
    { title: "Welcome to the HR console", body: "This is what HR sees: every request, approval and automation for Northwind Group, a made-up company with 28 staff. Take a minute to look round." },
    { target: "viewas", title: "Switch person", body: "See the app as Amaka (HR), Folake (Head of HR), Tunde (a manager) or Chidinma (staff). Each person sees only what their role allows." },
    { target: "clock", title: "Move time forward", body: "The demo has its own clock. Press +1 working day and watch reminders, escalations, birthdays and scheduled posts fire by themselves." },
    { target: "kpis", title: "Everything at a glance", body: "Open requests, items waiting on you, what's late and how fast requests are resolved. The numbers count up from the live data." },
    { target: "nav-approvals", title: "Approve in one place", body: "Every request waiting on HR, oldest first. Approve, or reject with a reason the requester will see." },
    { target: "bell", title: "Notifications", body: "In-app alerts. The same events go out as Outlook emails and Teams posts, which you can read under Emails & Teams." },
    { target: "nav-settings", title: "Change the rules, no developer", body: "Edit approval routes, timings, leave allowance, roles and Microsoft 365 switches. Every change is written to the audit log." },
    { target: "portal", title: "The staff side", body: "Staff and managers use a separate, phone-first People portal to ask for leave and letters and track them. Try it next." },
  ],
  ess: [
    { title: "Welcome to the People portal", body: "This is what staff and managers use, mostly on their phones. Everything here connects straight to the HR console." },
    { target: "ess-new", title: "Ask HR for anything", body: "Leave, letters, record changes, ID cards and payslip queries. Leave checks your balance and counts working days for you." },
    { target: "ess-requests", title: "Track every request", body: "See exactly who has it now, how long it's been there, and download approved letters as PDFs." },
    { target: "bell", title: "Never chase HR again", body: "You're told when a request moves, is approved or needs something from you." },
    { target: "viewas", title: "Try another person", body: "Switch to Tunde to approve as a manager, or to Amaka to see the HR console." },
  ],
};

const KEY = (v: string) => `hrsd-tour-${v}`;

export function TourButton({ variant, className = "grid" }: { variant: "hr" | "ess"; className?: string }) {
  return (
    <button onClick={() => window.dispatchEvent(new CustomEvent("tour:start", { detail: variant }))} aria-label="Take the tour" title="Take the tour" className={`${className} h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-white text-pine-800 transition hover:border-pine-300`}>
      <CircleHelp size={19} />
    </button>
  );
}

function rectOf(name?: string) {
  if (!name) return null;
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`));
  const el = els.find((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0);
  if (!el) return null;
  el.scrollIntoView({ block: "nearest", behavior: "instant" as ScrollBehavior });
  return el.getBoundingClientRect();
}

export function Tour({ variant, autoStartOn }: { variant: "hr" | "ess"; autoStartOn: string }) {
  const path = usePathname();
  const [i, setI] = useState<number | null>(null);
  const [r, setR] = useState<DOMRect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const steps = STEPS[variant];

  const close = useCallback(() => {
    setI(null);
    try { localStorage.setItem(KEY(variant), "done"); } catch {}
  }, [variant]);

  useEffect(() => {
    const go = (e: Event) => { if ((e as CustomEvent).detail === variant) setI(0); };
    window.addEventListener("tour:start", go);
    let t: ReturnType<typeof setTimeout> | undefined;
    try {
      if (path === autoStartOn && !localStorage.getItem(KEY(variant)) && !navigator.webdriver) t = setTimeout(() => setI(0), 900);
    } catch {}
    return () => { window.removeEventListener("tour:start", go); if (t) clearTimeout(t); };
  }, [variant, autoStartOn, path]);

  useLayoutEffect(() => {
    if (i === null) return;
    const upd = () => setR(rectOf(steps[i].target));
    upd();
    window.addEventListener("resize", upd);
    return () => window.removeEventListener("resize", upd);
  }, [i, steps]);

  useEffect(() => {
    if (i === null) return;
    card.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setI((n) => (n === null ? n : n < steps.length - 1 ? n + 1 : (close(), null)));
      if (e.key === "ArrowLeft") setI((n) => (n ? n - 1 : n));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [i, steps.length, close]);

  if (i === null) return null;
  const s = steps[i];
  const pad = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const W = Math.min(360, vw - 24);
  let pos: React.CSSProperties = { left: (vw - W) / 2, top: vh / 2 - 120 };
  if (r) {
    const below = r.bottom + 16 + 220 < vh;
    const left = Math.min(Math.max(12, r.left + r.width / 2 - W / 2), vw - W - 12);
    pos = below ? { left, top: r.bottom + 16 } : { left, top: Math.max(12, r.top - 16 - 220) };
    if (r.right + W + 24 < vw && r.width < 300 && r.left < 280) pos = { left: r.right + 16, top: Math.min(Math.max(12, r.top - 20), vh - 240) };
  }

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="absolute inset-0" onClick={close} />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-2xl ring-4 ring-saffron-400"
        style={{ boxShadow: "0 0 0 9999px rgb(8 42 38 / 0.62)" }}
        initial={false}
        animate={r ? { left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2, opacity: 1 } : { left: vw / 2, top: vh / 2, width: 0, height: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={i} ref={card} tabIndex={-1}
          initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
          transition={{ type: "spring", stiffness: 340, damping: 28 }}
          style={{ ...pos, width: W }}
          className="absolute rounded-3xl bg-white p-5 shadow-2xl outline-none"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">Step {i + 1} of {steps.length}</p>
            <button onClick={close} aria-label="Close the tour" className="-m-2 grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-stone-100"><X size={17} /></button>
          </div>
          <h2 id="tour-title" className="mt-1 font-display text-xl font-semibold tracking-tight">{s.title}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{s.body}</p>
          <div className="mt-4 flex items-center gap-1.5" aria-hidden>
            {steps.map((_, n) => <motion.span key={n} animate={{ width: n === i ? 22 : 7, backgroundColor: n <= i ? "#0B3832" : "#E7E3D9" }} className="h-1.5 rounded-full" />)}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <button onClick={close} className="min-h-11 px-2 text-sm font-semibold text-muted hover:text-ink">Skip tour</button>
            <div className="flex gap-2">
              {i > 0 && <button onClick={() => setI(i - 1)} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-xl border border-line"><ArrowLeft size={17} /></button>}
              <button onClick={() => (i < steps.length - 1 ? setI(i + 1) : close())} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-pine-800 px-4 font-semibold text-white">
                {i < steps.length - 1 ? <>Next <ArrowRight size={16} /></> : "Start exploring"}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
