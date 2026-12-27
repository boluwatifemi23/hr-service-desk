"use client";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";

/** Parcel-style tracker: Submitted → steps → Done. */
export function Tracker({ labels, current, rejected, done }: { labels: string[]; current: number; rejected?: boolean; done?: boolean }) {
  const last = labels.length - 1;
  const reach = done ? last : current;
  return (
    <div className="relative mt-4">
      <div className="absolute left-3 right-3 top-3 h-1 rounded-full bg-stone-100" />
      <motion.div
        className={`absolute left-3 top-3 h-1 rounded-full ${rejected ? "bg-stone-300" : "bg-pine-600"}`}
        initial={{ width: 0 }} whileInView={{ width: `calc((100% - 24px) * ${reach / last})` }} viewport={{ once: true }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
      <ol className="relative flex justify-between">
        {labels.map((l, i) => {
          const passed = i < reach || (done && i === last);
          const here = i === reach && !done;
          return (
            <li key={l + i} className="flex w-0 flex-1 flex-col items-center first:items-start last:items-end">
              <motion.span
                initial={{ scale: 0.4, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.12, type: "spring", stiffness: 300, damping: 18 }}
                className={`grid h-7 w-7 place-items-center rounded-full ring-4 ring-white ${rejected && here ? "bg-stone-300 text-white" : passed ? "bg-pine-700 text-white" : here ? "bg-saffron-400 text-pine-950" : "bg-stone-100 text-muted"}`}
              >
                {rejected && here ? <X size={14} /> : passed ? <Check size={14} /> : <span className="text-[11px] font-bold">{i + 1}</span>}
                {here && !rejected && <span className="absolute h-7 w-7 rounded-full animate-pulse-dot" />}
              </motion.span>
              <span className={`mt-1.5 text-center text-[11px] leading-tight sm:text-xs ${here ? "font-semibold text-ink" : "text-muted"}`}>{rejected && here ? "Rejected" : l}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
