"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, RotateCcw } from "lucide-react";
import { Avatar } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { resetDemo, setViewAs } from "@/lib/actions";
import { PERSONAS } from "@/lib/personas";

export function ViewAs({ viewerId }: { viewerId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const me = PERSONAS.find((p) => p.id === viewerId) ?? PERSONAS[0];

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pick = (id: string) =>
    start(async () => {
      const r = await setViewAs(id);
      setOpen(false);
      router.push(r.home);
      router.refresh();
    });

  const reset = () =>
    start(async () => {
      await resetDemo();
      setConfirm(false);
      router.refresh();
    });

  return (
    <div ref={ref} data-tour="viewas" className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white py-1 pl-1 pr-2.5 text-left text-sm transition hover:border-pine-300">
        <Avatar name={me.name} size={34} />
        <span className="hidden whitespace-nowrap leading-tight xl:block">
          <span className="block text-[11px] text-muted">Viewing as</span>
          <span className="block font-semibold">{me.name.split(" ")[0]} · {me.label}</span>
        </span>
        <ChevronDown size={16} className={clsx("text-muted transition", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(92vw,340px)] origin-top-right overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-2xl"
          >
            <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">View the demo as</p>
            {PERSONAS.map((p) => (
              <button key={p.id} role="menuitem" disabled={pending} onClick={() => pick(p.id)} className={clsx("flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-paper", p.id === me.id && "bg-pine-50")}>
                <Avatar name={p.name} size={38} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{p.name} <span className="font-normal text-muted">· {p.label}</span></span>
                  <span className="block text-xs text-muted">{p.blurb}</span>
                </span>
                {p.id === me.id && <Check size={18} className="text-pine-700" />}
              </button>
            ))}
            <div className="mt-1 border-t border-line pt-2">
              <button onClick={() => { setOpen(false); setConfirm(true); }} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-red-50">
                <RotateCcw size={16} /> Reset demo data
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset the demo?">
        <p className="text-muted">Every request, approval and automation goes back to the starting data, and the demo clock returns to Thursday 7 January, 9:00am.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button onClick={() => setConfirm(false)} className="min-h-11 rounded-xl border border-line px-4 font-semibold">Keep my changes</button>
          <button onClick={reset} disabled={pending} className="min-h-11 rounded-xl bg-danger px-4 font-semibold text-white disabled:opacity-60">{pending ? "Resetting…" : "Reset demo"}</button>
        </div>
      </Modal>
    </div>
  );
}
