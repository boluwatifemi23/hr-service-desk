"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { markAllRead } from "@/lib/actions";

export function MarkAll() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(async () => { await markAllRead(); router.refresh(); })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold transition hover:border-pine-300 disabled:opacity-60">
      <CheckCheck size={16} /> Mark all read
    </button>
  );
}
