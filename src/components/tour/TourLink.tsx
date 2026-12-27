"use client";
import { CircleHelp } from "lucide-react";

export function TourLink({ variant }: { variant: "hr" | "ess" }) {
  return (
    <button onClick={() => window.dispatchEvent(new CustomEvent("tour:start", { detail: variant }))} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-pine-800 hover:border-pine-300">
      <CircleHelp size={16} /> Take the tour again
    </button>
  );
}
