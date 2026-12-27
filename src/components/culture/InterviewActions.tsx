"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setInterviewStatus } from "@/lib/actions";

export function InterviewActions({ id }: { id: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (s: "done" | "cancelled") => start(async () => { await setInterviewStatus(id, s); router.refresh(); });
  return (
    <div className="flex gap-2">
      <button disabled={pending} onClick={() => set("done")} className="min-h-10 rounded-lg border border-line px-3 text-sm font-semibold hover:border-pine-300">Mark done</button>
      <button disabled={pending} onClick={() => set("cancelled")} className="min-h-10 rounded-lg px-3 text-sm font-semibold text-danger hover:bg-red-50">Cancel</button>
    </div>
  );
}
