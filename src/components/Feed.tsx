"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CalendarHeart, CornerDownRight, FileWarning, PartyPopper, Send, Siren, UserPlus } from "lucide-react";
import { fmtWhen } from "@/lib/time";

const ICON: Record<string, { icon: typeof Bell; cls: string }> = {
  remind: { icon: Bell, cls: "bg-saffron-100 text-saffron-700" },
  escalate: { icon: Siren, cls: "bg-red-50 text-danger" },
  route: { icon: CornerDownRight, cls: "bg-pine-50 text-pine-700" },
  docs: { icon: FileWarning, cls: "bg-saffron-50 text-saffron-700" },
  birthday: { icon: CalendarHeart, cls: "bg-saffron-100 text-saffron-700" },
  onboarding: { icon: UserPlus, cls: "bg-pine-50 text-pine-700" },
  notify: { icon: Send, cls: "bg-pine-50 text-pine-700" },
  culture: { icon: PartyPopper, cls: "bg-saffron-100 text-saffron-700" },
};

export function Feed({ items, now }: { items: { id: number; rule: string; message: string; at: string }[]; now: string }) {
  return (
    <ul className="relative flex flex-col">
      <AnimatePresence initial={false}>
        {items.map((it, i) => {
          const I = ICON[it.rule] ?? ICON.notify;
          return (
            <motion.li
              key={it.id}
              layout
              initial={{ opacity: 0, x: -24, backgroundColor: "rgba(247,174,42,0.25)" }}
              animate={{ opacity: 1, x: 0, backgroundColor: "rgba(247,174,42,0)" }}
              transition={{ duration: 0.6, delay: i * 0.04, backgroundColor: { duration: 2.4 } }}
              className="flex gap-3 rounded-xl px-2 py-3"
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${I.cls}`}><I.icon size={17} /></span>
              <div className="min-w-0 text-sm">
                <p><span className="font-semibold">System</span> {it.message}</p>
                <p className="mt-0.5 text-xs text-muted">{fmtWhen(it.at, now)}</p>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
