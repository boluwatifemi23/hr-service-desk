"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BadgeCheck, Send } from "lucide-react";
import { sendDocReminder, setDocStatus } from "@/lib/actions";

const STYLE = { verified: "bg-pine-700 text-white", received: "bg-saffron-400 text-pine-950", missing: "bg-white text-danger ring-1 ring-inset ring-red-200" };
const ICON = { verified: "✓", received: "?", missing: "!" };

/** One document chip; HR clicks a received one to verify it. */
export function DocChip({ id, status, label }: { id: number; status: "missing" | "received" | "verified"; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const can = status === "received";
  return (
    <button disabled={!can || pending} title={`${label}: ${status}${can ? " (click to verify)" : ""}`} aria-label={`${label}: ${status}`}
      onClick={() => start(async () => { await setDocStatus(id, "verified"); router.refresh(); })}
      className={clsx("grid h-8 w-8 place-items-center rounded-lg text-sm font-bold transition", STYLE[status], can && "animate-pulse hover:scale-110", pending && "opacity-50")}>
      {ICON[status]}
    </button>
  );
}

export function RemindButton({ employeeId, missing, reminded, toVerify = 0 }: { employeeId: string; missing: number; reminded: boolean; toVerify?: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);
  if (!missing) return toVerify ? <span className="text-sm font-semibold text-saffron-700">{toVerify} to verify</span> : <span className="inline-flex items-center gap-1 text-sm font-semibold text-pine-700"><BadgeCheck size={16} />Complete</span>;
  return (
    <button disabled={pending || sent} onClick={() => start(async () => { await sendDocReminder(employeeId); setSent(true); router.refresh(); })}
      className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-white px-3 text-sm font-semibold transition hover:border-pine-300 disabled:opacity-60">
      <Send size={14} />{sent ? "Sent" : reminded ? "Remind again" : `Remind (${missing})`}
    </button>
  );
}
