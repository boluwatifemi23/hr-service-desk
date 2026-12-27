"use client";
import clsx from "clsx";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { toggleTask } from "@/lib/actions";

const OWNER: Record<string, string> = { hr: "HR", it: "IT", facilities: "Facilities", manager: "Manager" };

export function TaskCheck({ id, title, owner, due, done, overdue, canEdit }: { id: number; title: string; owner: string; due: string; done: boolean; overdue: boolean; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [on, setOn] = useOptimistic(done);
  const flip = () => start(async () => { setOn(!on); await toggleTask(id); router.refresh(); });
  return (
    <button disabled={!canEdit || pending} onClick={flip} className={clsx("flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition", canEdit && "hover:bg-paper", overdue && !on && "bg-red-50")}>
      <motion.span animate={{ scale: on ? [1, 1.25, 1] : 1 }} className={clsx("grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 transition", on ? "border-pine-700 bg-pine-700 text-white" : overdue ? "border-danger" : "border-stone-300")}>
        {on && <Check size={14} strokeWidth={3} />}
      </motion.span>
      <span className="min-w-0 flex-1">
        <span className={clsx("block text-sm", on ? "text-muted line-through" : "font-medium")}>{title}</span>
        <span className={clsx("block text-xs", overdue && !on ? "font-semibold text-danger" : "text-muted")}>{OWNER[owner]} · {overdue && !on ? `overdue since ${due.slice(8)}/${due.slice(5, 7)}, owner notified` : `due ${due.slice(8)}/${due.slice(5, 7)}`}</span>
      </span>
    </button>
  );
}
