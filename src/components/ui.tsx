import clsx from "clsx";
import { STAGE_LABEL } from "@/lib/constants";

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx("rounded-2xl border border-line bg-white shadow-[0_1px_0_rgb(19_33_31/0.04)]", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHead({ title, action, sub }: { title: string; action?: React.ReactNode; sub?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 sm:px-6">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

const TONE = {
  pine: "bg-pine-50 text-pine-700 ring-pine-200",
  saffron: "bg-saffron-50 text-saffron-700 ring-saffron-200",
  danger: "bg-red-50 text-danger ring-red-200",
  neutral: "bg-stone-100 text-muted ring-stone-200",
  dark: "bg-pine-800 text-white ring-pine-800",
} as const;

export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof TONE; children: React.ReactNode; className?: string }) {
  return <span className={clsx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", TONE[tone], className)}>{children}</span>;
}

export function StatusBadge({ stage, escalated, reminded }: { stage: string; escalated?: boolean; reminded?: boolean }) {
  if (stage === "done") return <Badge tone="pine">Done</Badge>;
  if (stage === "rejected") return <Badge>Rejected</Badge>;
  if (escalated) return <Badge tone="danger">Escalated</Badge>;
  if (reminded) return <Badge tone="saffron">Reminder sent</Badge>;
  return <Badge tone={stage === "submitted" ? "neutral" : "pine"}>{STAGE_LABEL[stage]}</Badge>;
}

const AV = ["bg-pine-700 text-pine-50", "bg-saffron-300 text-pine-950", "bg-pine-200 text-pine-900", "bg-saffron-100 text-saffron-700", "bg-pine-500 text-white"];
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const i = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AV.length;
  return (
    <span aria-hidden className={clsx("inline-grid shrink-0 place-items-center rounded-full font-semibold", AV[i])} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </span>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="text-sm text-muted">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}
