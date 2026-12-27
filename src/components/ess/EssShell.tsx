"use client";
import clsx from "clsx";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Heart, Home, LayoutDashboard, Plus, UserRound, Users } from "lucide-react";
import { Tour, TourButton } from "@/components/tour/Tour";
import { DemoClock } from "@/components/shell/DemoClock";
import { ViewAs } from "@/components/shell/ViewAs";
import { Bell } from "@/components/notify/Bell";
import type { NoteItem } from "@/components/notify/NoteList";
import type { Role } from "@/lib/personas";

type V = { id: string; name: string; role: Role; teamPending: number };

export function EssShell({ children, viewer, now, notes }: { children: React.ReactNode; viewer: V; now: string; notes: { items: NoteItem[]; unread: number } }) {
  const path = usePathname();
  const tabs = [
    { href: "/ess", label: "Home", icon: Home, exact: true },
    { href: "/ess/requests", label: "Requests", icon: ClipboardList },
    { href: "/ess/new", label: "New", icon: Plus, big: true },
    ...(viewer.role === "manager" ? [{ href: "/ess/team", label: "Team", icon: Users, badge: viewer.teamPending }] : []),
    { href: "/ess/culture", label: "Culture", icon: Heart },
    { href: "/ess/profile", label: "Me", icon: UserRound },
  ] as { href: string; label: string; icon: typeof Home; exact?: boolean; big?: boolean; badge?: number }[];
  const on = (t: (typeof tabs)[number]) => (t.exact ? path === t.href : path.startsWith(t.href));
  const hr = viewer.role === "hr_admin" || viewer.role === "head_hr";

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/ess" className="flex items-center gap-2.5" aria-label="Northwind People home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-pine-800 font-display text-lg font-bold text-saffron-400">N</span>
            <span className="hidden font-display text-[17px] font-semibold leading-none tracking-tight sm:block">Northwind<span className="block text-xs font-normal text-muted">People portal</span></span>
          </Link>
          <nav aria-label="Portal" className="ml-4 hidden items-center gap-1 lg:flex">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={on(t) ? "page" : undefined} {...(t.href === "/ess/new" ? { "data-tour": "ess-new" } : t.href === "/ess/requests" ? { "data-tour": "ess-requests" } : {})} className={clsx("relative flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition", on(t) ? "text-pine-950" : "text-muted hover:text-ink")}>
                {on(t) && <motion.span layoutId="ess-pill" className="absolute inset-0 rounded-xl bg-saffron-100" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <t.icon size={16} className="relative" />
                <span className="relative">{t.label === "New" ? "New request" : t.label === "Me" ? "Profile" : t.label}</span>
                {!!t.badge && <span className="relative rounded-full bg-saffron-400 px-1.5 text-xs font-bold text-pine-950">{t.badge}</span>}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {hr && (
              <Link href="/dashboard" className="hidden min-h-11 items-center gap-2 rounded-xl bg-pine-800 px-3 text-sm font-semibold text-white sm:flex"><LayoutDashboard size={16} /> HR console</Link>
            )}
            <TourButton variant="ess" className="hidden min-[420px]:grid" />
            <DemoClock now={now} compact />
            <Bell items={notes.items} unread={notes.unread} now={now} allHref="/ess/notifications" />
            <ViewAs viewerId={viewer.id} />
          </div>
        </div>
        <p className="border-t border-line bg-saffron-50 px-4 py-1 text-center text-[11px] font-medium text-saffron-700">Demo data · Northwind Group is a fictional company</p>
      </header>

      <motion.main id="main" tabIndex={-1} key={path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-5xl px-4 pb-32 pt-6 sm:px-6 lg:pb-16">
        {children}
      </motion.main>

      <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-end justify-around px-2 pt-1.5">
          {tabs.map((t) =>
            t.big ? (
              <Link key={t.href} href={t.href} aria-label="New request" data-tour="ess-new" className="-mt-6 mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-saffron-400 text-pine-950 shadow-lg shadow-saffron-400/40 ring-4 ring-white transition active:scale-95">
                <Plus size={26} strokeWidth={2.5} />
              </Link>
            ) : (
              <Link key={t.href} href={t.href} aria-current={on(t) ? "page" : undefined} {...(t.href === "/ess/new" ? { "data-tour": "ess-new" } : t.href === "/ess/requests" ? { "data-tour": "ess-requests" } : {})} className={clsx("relative flex min-h-14 min-w-12 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on(t) ? "text-pine-800" : "text-muted")}>
                <t.icon size={21} strokeWidth={on(t) ? 2.4 : 1.8} />
                {t.label}
                {on(t) && <motion.span layoutId="ess-dot" className="absolute bottom-0.5 h-1 w-5 rounded-full bg-saffron-400" />}
                {!!t.badge && <span className="absolute right-1.5 top-1 rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">{t.badge}</span>}
              </Link>
            ),
          )}
        </div>
      </nav>
      <Tour variant="ess" autoStartOn="/ess" />
    </div>
  );
}
