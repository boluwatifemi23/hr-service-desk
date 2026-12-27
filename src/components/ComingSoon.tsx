"use client";
import { motion } from "motion/react";
import Link from "next/link";

export function ComingSoon({ title, stage, points }: { title: string; stage: string; points: string[] }) {
  return (
    <div className="mx-auto grid max-w-3xl place-items-center py-10 text-center">
      <motion.div initial={{ scale: 0.6, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="grid h-20 w-20 place-items-center rounded-3xl bg-saffron-400 font-display text-3xl font-bold text-pine-950">{stage}</motion.div>
      <motion.h1 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="mt-6 font-display text-4xl font-semibold tracking-tight">{title}</motion.h1>
      <p className="mt-2 text-muted">Designed and planned. Arrives in stage {stage} of the build.</p>
      <ul className="mt-8 grid w-full gap-3 text-left sm:grid-cols-2">
        {points.map((p, i) => (
          <motion.li key={p} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.07 }} className="rounded-2xl border border-line bg-white p-4 text-sm">{p}</motion.li>
        ))}
      </ul>
      <Link href="/dashboard" className="mt-8 inline-flex min-h-11 items-center rounded-xl bg-pine-800 px-5 font-semibold text-white">Back to dashboard</Link>
    </div>
  );
}
