"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { FastForward, Zap } from "lucide-react";
import { advanceDay } from "@/lib/actions";
import { fmtDay } from "@/lib/time";

export function DemoClock({ now, compact = false }: { now: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [toast, setToast] = useState<{ fired: number; day: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const go = () =>
    start(async () => {
      const r = await advanceDay();
      router.refresh();
      setToast({ fired: r.fired, day: fmtDay(r.now) });
      setTimeout(() => setToast(null), 4200);
    });

  return (
    <>
      <div data-tour="clock" className="flex items-center gap-1 rounded-xl border border-line bg-white p-1 pl-3 text-sm">
        {!compact && <span className="hidden whitespace-nowrap text-muted sm:inline">Demo clock</span>}
        <motion.span key={now} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-semibold tabular whitespace-nowrap sm:ml-1">{fmtDay(now)}</motion.span>
        <button onClick={go} disabled={pending} className="ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-pine-800 px-3 font-semibold text-white transition hover:bg-pine-700 disabled:opacity-60">
          <FastForward size={15} className={pending ? "animate-pulse" : ""} />
          {compact ? <span className="whitespace-nowrap">+1 day</span> : <><span className="hidden whitespace-nowrap sm:inline">+1 working day</span><span className="sm:hidden">+1 day</span></>}
        </button>
      </div>
      {mounted && createPortal(
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className="fixed inset-x-0 bottom-24 z-50 mx-auto flex w-[min(92vw,420px)] items-center gap-3 rounded-2xl bg-pine-900 p-4 text-white shadow-2xl md:bottom-8"
            initial={{ y: 40, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-saffron-400 text-pine-950"><Zap size={20} /></span>
            <p className="text-sm"><strong className="font-semibold">{toast.day}, 9:00am.</strong> The system ran {toast.fired} automation{toast.fired === 1 ? "" : "s"}: reminders, escalations and celebration posts. See “What the system did”.</p>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
}
