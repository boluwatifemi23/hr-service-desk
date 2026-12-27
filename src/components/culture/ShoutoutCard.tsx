"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { clap, featureShoutout } from "@/lib/actions";
import { Avatar } from "@/components/ui";

type S = { id: number; from: string; to: string; toTitle: string; value: string; message: string; at: string; featured: boolean; claps: number };

export function ShoutoutCard({ s, when, canFeature = false, big = false }: { s: S; when: string; canFeature?: boolean; big?: boolean }) {
  const router = useRouter();
  const [n, setN] = useState(s.claps);
  const [burst, setBurst] = useState(0);
  const [, start] = useTransition();
  const doClap = () => { setN((x) => x + 1); setBurst((b) => b + 1); start(async () => { await clap(s.id); }); };
  return (
    <div className={clsx("break-inside-avoid rounded-3xl border p-5", big ? "grain relative overflow-hidden border-pine-800 bg-pine-900 text-white sm:p-8" : "mb-4 border-line bg-white")}>
      {big && <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-saffron-400 px-3 py-1 text-xs font-bold text-pine-950"><Star size={13} />Shout-out of the week</span>}
      <div className="flex items-center gap-3">
        <Avatar name={s.to} size={big ? 52 : 40} />
        <div className="min-w-0">
          <p className={clsx("font-semibold", big && "font-display text-2xl")}>{s.to}</p>
          <p className={clsx("text-sm", big ? "text-pine-200" : "text-muted")}>{s.toTitle}</p>
        </div>
      </div>
      <span className={clsx("mt-4 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold", big ? "bg-white/10 text-saffron-300" : "bg-saffron-100 text-saffron-700")}>{s.value}</span>
      <p className={clsx("mt-2 leading-relaxed", big ? "text-lg text-pine-50" : "text-[15px]")}>“{s.message}”</p>
      <div className={clsx("mt-4 flex items-center justify-between gap-2 text-sm", big ? "text-pine-200" : "text-muted")}>
        <span>From {s.from} · {when}</span>
        <div className="flex items-center gap-1">
          {canFeature && !s.featured && <button onClick={() => start(async () => { await featureShoutout(s.id); router.refresh(); })} className="min-h-10 rounded-lg px-2 text-xs font-semibold text-pine-700 hover:bg-pine-50">Feature</button>}
          <button onClick={doClap} aria-label={`Clap, ${n} claps`} className={clsx("relative inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 font-semibold transition active:scale-95", big ? "bg-white/10 text-white" : "bg-paper text-ink")}>
            <span className="text-base">👏</span><span className="tabular">{n}</span>
            <AnimatePresence>{burst > 0 && <motion.span key={burst} initial={{ y: 0, opacity: 1, scale: 1 }} animate={{ y: -34, opacity: 0, scale: 1.6 }} transition={{ duration: 0.7 }} className="pointer-events-none absolute left-2 top-0 text-lg">👏</motion.span>}</AnimatePresence>
          </button>
        </div>
      </div>
    </div>
  );
}
