"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bell as BellIcon } from "lucide-react";
import { markAllRead } from "@/lib/actions";
import { NoteList, type NoteItem } from "./NoteList";

export function Bell({ items, unread, now, allHref }: { items: NoteItem[]; unread: number; now: string; allHref: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [, start] = useTransition();
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={ref} data-tour="bell" className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Notifications, ${unread} unread`} className="relative grid h-11 w-11 place-items-center rounded-xl border border-line bg-white transition hover:border-pine-300">
        <motion.span key={unread} animate={unread ? { rotate: [0, -16, 14, -10, 6, 0] } : {}} transition={{ duration: 0.7 }}><BellIcon size={18} /></motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span key={unread} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}
              className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white ring-2 ring-white">
              {unread > 99 ? "99+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
            className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[400px]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-display text-lg font-semibold">Notifications</p>
              {unread > 0 && <button onClick={() => start(async () => { await markAllRead(); router.refresh(); })} className="min-h-9 rounded-lg px-2 text-sm font-semibold text-pine-700 hover:bg-pine-50">Mark all read</button>}
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2"><NoteList items={items} now={now} onOpen={() => setOpen(false)} dense /></div>
            <Link href={allHref} onClick={() => setOpen(false)} className="block border-t border-line py-3 text-center text-sm font-semibold text-pine-700 hover:bg-paper">See all notifications</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
