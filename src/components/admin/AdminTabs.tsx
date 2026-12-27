"use client";
import clsx from "clsx";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FileText, GitBranch, ScrollText, Users, Wand2 } from "lucide-react";

const TABS = [
  { href: "/admin", label: "Approval routes", icon: GitBranch },
  { href: "/admin/users", label: "Users and roles", icon: Users },
  { href: "/admin/departments", label: "Departments", icon: Building2 },
  { href: "/admin/policies", label: "Leave and letters", icon: FileText },
  { href: "/admin/microsoft-365", label: "Microsoft 365", icon: Wand2 },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
];

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Settings" className="-mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1">
      {TABS.map((t) => {
        const on = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={clsx("relative flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition", on ? "text-pine-950" : "text-muted hover:text-ink")}>
            {on && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-xl bg-saffron-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <t.icon size={16} className="relative" />
            <span className="relative">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
