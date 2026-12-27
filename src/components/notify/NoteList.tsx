"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bell, CalendarHeart, CheckCircle2, CornerDownRight, FileWarning, Inbox, Siren, XCircle } from "lucide-react";
import { markRead } from "@/lib/actions";
import { fmtWhen } from "@/lib/time";

const ICON: Record<string, { i: typeof Bell; c: string }> = {
  approval: { i: CornerDownRight, c: "bg-pine-50 text-pine-700" },
  reminder: { i: Bell, c: "bg-saffron-100 text-saffron-700" },
  escalated: { i: Siren, c: "bg-red-50 text-danger" },
  approved: { i: CheckCircle2, c: "bg-pine-50 text-pine-700" },
  done: { i: CheckCircle2, c: "bg-pine-800 text-white" },
  rejected: { i: XCircle, c: "bg-stone-100 text-muted" },
  received: { i: Inbox, c: "bg-pine-50 text-pine-700" },
  docs: { i: FileWarning, c: "bg-saffron-50 text-saffron-700" },
  birthday: { i: CalendarHeart, c: "bg-saffron-400 text-pine-950" },
};

export type NoteItem = { id: number; kind: string; title: string; body: string; link: string; at: string; read: boolean };

export function NoteList({ items, now, onOpen, dense = false }: { items: NoteItem[]; now: string; onOpen?: () => void; dense?: boolean }) {
  const router = useRouter();
  const [, start] = useTransition();
  const open = (n: NoteItem) => {
    onOpen?.();
    start(async () => {
      if (!n.read) await markRead(n.id);
      router.push(n.link);
    });
  };
  if (!items.length) return <p className="p-8 text-center text-sm text-muted">You're all caught up.</p>;
  return (
    <ul className="flex flex-col">
      <AnimatePresence initial={false}>
        {items.map((n, i) => {
          const I = ICON[n.kind] ?? ICON.received;
          return (
            <motion.li key={n.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <button onClick={() => open(n)} className={clsx("flex w-full items-start gap-3 rounded-xl text-left transition hover:bg-paper", dense ? "p-2.5" : "p-3.5", !n.read && "bg-saffron-50/60")}>
                <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", I.c)}><I.i size={16} /></span>
                <span className="min-w-0 flex-1">
                  <span className={clsx("block text-sm", !n.read ? "font-semibold" : "font-medium")}>{n.title}</span>
                  <span className="line-clamp-2 block text-sm text-muted">{n.body}</span>
                  <span className="mt-0.5 block text-xs text-muted">{fmtWhen(n.at, now)}</span>
                </span>
                {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-saffron-500" aria-label="Unread" />}
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
