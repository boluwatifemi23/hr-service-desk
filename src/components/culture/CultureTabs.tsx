"use client";
import clsx from "clsx";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Heart, Megaphone, MessageSquareHeart, UsersRound } from "lucide-react";

const TABS = [
  { href: "/culture", label: "Calendar", icon: CalendarDays },
  { href: "/culture/announcements", label: "Announcements", icon: Megaphone },
  { href: "/culture/shoutouts", label: "Shout-outs", icon: Heart },
  { href: "/culture/pulse", label: "Pulse surveys", icon: MessageSquareHeart },
  { href: "/culture/interviews", label: "Interviews", icon: UsersRound },
];

export function CultureTabs() {
  const path = usePathname();
  return (
    <nav aria-label="People & Culture" className="-mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1">
      {TABS.map((t) => {
        const on = t.href === "/culture" ? path === "/culture" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={clsx("relative flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition", on ? "text-pine-950" : "text-muted hover:text-ink")}>
            {on && <motion.span layoutId="culture-tab" className="absolute inset-0 rounded-xl bg-saffron-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <t.icon size={16} className="relative" />
            <span className="relative">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
