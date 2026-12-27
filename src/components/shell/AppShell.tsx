"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity, CalendarDays, CalendarHeart, FileCheck2, CheckCheck, Inbox, LayoutDashboard, Mail, Menu, Search, Settings, Smartphone, Sparkles, UserPlus, Users, X,
} from "lucide-react";
import { DemoClock } from "./DemoClock";
import { Tour, TourButton } from "@/components/tour/Tour";
import { ViewAs } from "./ViewAs";
import { Bell as NoteBell } from "@/components/notify/Bell";
import type { NoteItem } from "@/components/notify/NoteList";
import type { Role } from "@/lib/personas";

type Item = { href: string; label: string; short?: string; icon: typeof Inbox; soon?: boolean; roles: Role[] };
const ALL: Role[] = ["hr_admin", "head_hr", "manager", "staff"];
const HRR: Role[] = ["hr_admin", "head_hr"];
const NAV: Item[] = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, roles: HRR },
  { href: "/approvals", label: "Approvals", icon: CheckCheck, roles: HRR },
  { href: "/requests", label: "All requests", short: "Requests", icon: Inbox, roles: HRR },
  { href: "/activity", label: "Automation log", short: "Log", icon: Activity, roles: HRR },
  { href: "/messages", label: "Emails & Teams", short: "Messages", icon: Mail, roles: HRR },
  { href: "/leave", label: "Leave calendar", short: "Leave", icon: CalendarDays, roles: HRR },
  { href: "/onboarding", label: "Onboarding", icon: UserPlus, roles: HRR },
  { href: "/documents", label: "Documents", short: "Docs", icon: FileCheck2, roles: HRR },
  { href: "/culture", label: "People & Culture", short: "Culture", icon: CalendarHeart, roles: HRR },
  { href: "/directory", label: "Directory", icon: Users, roles: ALL },
  { href: "/admin", label: "Settings", icon: Settings, roles: HRR },
];
const active = (path: string, href: string) => (href === "/requests" ? path === "/requests" || (/^\/requests\/HR-/.test(path)) : path.startsWith(href));

function Logo({ light = true }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="HR Service Desk home">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-saffron-400 text-pine-950">
        <Sparkles size={18} strokeWidth={2.4} />
      </span>
      <span className={clsx("font-display text-[17px] font-semibold leading-none tracking-tight", light ? "text-white" : "text-ink")}>
        Northwind<span className="block text-xs font-normal text-pine-200/80">HR Service Desk</span>
      </span>
    </Link>
  );
}

function NavList({ path, onNavigate, inboxCount, nav }: { path: string; onNavigate?: () => void; inboxCount: number; nav: Item[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {nav.map(({ href, label, icon: Icon, soon }) => {
        const isOn = active(path, href);
        return (
          <li key={href}>
            <Link href={href} onClick={onNavigate} aria-current={isOn ? "page" : undefined} data-tour={href === "/approvals" ? "nav-approvals" : href === "/admin" ? "nav-settings" : undefined} className={clsx("relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors", isOn ? "text-pine-950" : "text-pine-100/80 hover:bg-white/5 hover:text-white")}>
              {isOn && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-saffron-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Icon size={18} className="relative" />
              <span className="relative flex-1 font-medium">{label}</span>
              {href === "/approvals" && inboxCount > 0 && <span className={clsx("relative rounded-full px-2 text-xs font-bold", isOn ? "bg-pine-900 text-white" : "bg-saffron-400 text-pine-950")}>{inboxCount}</span>}
              {soon && <span className="relative text-[11px] uppercase tracking-wide opacity-60">soon</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

type ViewerLite = { id: string; name: string; title: string; role: Role };

export function AppShell({ children, now, inboxCount, viewer, notes }: { children: React.ReactNode; now: string; inboxCount: number; viewer: ViewerLite; notes: { items: NoteItem[]; unread: number } }) {
  const path = usePathname();
  const nav = NAV.filter((n) => n.roles.includes(viewer.role));
  const mobile = nav.filter((n) => !n.soon).slice(0, 3).concat({ href: "/ess", label: "My portal", short: "Me", icon: Smartphone, roles: ALL });
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); document.getElementById("global-search")?.focus(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      <aside className="grain relative hidden h-dvh flex-col gap-6 overflow-y-auto bg-pine-900 px-4 py-6 lg:sticky lg:top-0 lg:flex">
        <div className="px-2"><Logo /></div>
        <nav aria-label="Main"><NavList path={path} inboxCount={inboxCount} nav={nav} /></nav>
        <Link href="/ess" data-tour="portal" className="mt-auto flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 text-sm font-semibold text-pine-100 transition hover:bg-white/5">
          <Smartphone size={18} /> Open my employee portal
        </Link>
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-pine-200 font-semibold text-pine-900">{viewer.name.split(" ").map((p) => p[0]).join("")}</span>
          <div className="min-w-0 text-sm">
            <p className="truncate font-semibold text-white">{viewer.name}</p>
            <p className="truncate text-pine-200/70">{viewer.title}</p>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-pine-950/60 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="grain fixed inset-y-0 left-0 z-50 flex w-[86vw] max-w-80 flex-col gap-8 overflow-y-auto bg-pine-900 px-4 py-5 lg:hidden"
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
              aria-label="Menu"
            >
              <div className="flex items-center justify-between px-2">
                <Logo />
                <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-xl text-white hover:bg-white/10" aria-label="Close menu"><X /></button>
              </div>
              <NavList path={path} onNavigate={() => setOpen(false)} inboxCount={inboxCount} nav={nav} />
              <Link href="/ess" className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 text-sm font-semibold text-pine-100"><Smartphone size={18} /> Open my employee portal</Link>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button onClick={() => setOpen(true)} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
            <form action="/search" role="search" className="hidden min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-muted focus-within:border-pine-300 md:flex md:max-w-md">
              <Search size={16} />
              <input id="global-search" name="q" className="w-full bg-transparent text-ink outline-none placeholder:text-muted" placeholder="Search requests, staff, letters…" aria-label="Search requests and staff" />
              <kbd className="rounded border border-line px-1.5 text-[11px]" aria-hidden>/</kbd>
            </form>
            <Link href="/search" aria-label="Search" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white md:hidden"><Search size={18} /></Link>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden rounded-lg bg-saffron-100 px-2.5 py-1.5 text-xs font-semibold text-saffron-700 xl:inline">Demo data</span>
              <TourButton variant="hr" />
              <DemoClock now={now} />
              <NoteBell items={notes.items} unread={notes.unread} now={now} allHref="/notifications" />
              <ViewAs viewerId={viewer.id} />
            </div>
          </div>
        </header>

        <p className="border-b border-line bg-saffron-50 px-4 py-1.5 text-center text-xs font-medium text-saffron-700 xl:hidden">Demo data · Northwind Group is a fictional company</p>
        <motion.main id="main" tabIndex={-1} key={path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </motion.main>
      </div>
      <Tour variant="hr" autoStartOn="/dashboard" />

      {/* Phone bottom bar */}
      <nav aria-label="Quick" style={{ gridTemplateColumns: `repeat(${mobile.length}, minmax(0, 1fr))` }} className="fixed inset-x-3 bottom-3 z-30 grid rounded-2xl bg-pine-900/95 p-1.5 shadow-2xl shadow-pine-950/30 backdrop-blur md:hidden">
        {mobile.map(({ href, label, short, icon: Icon }) => {
          const isOn = active(path, href);
          return (
            <Link key={href} href={href} aria-current={isOn ? "page" : undefined} data-tour={href === "/approvals" ? "nav-approvals" : href === "/ess" ? "portal" : undefined} className={clsx("relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium", isOn ? "text-pine-950" : "text-pine-100/80")}>
              {isOn && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-xl bg-saffron-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Icon size={19} className="relative" />
              <span className="relative">{short ?? label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
