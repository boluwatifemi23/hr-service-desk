"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Modal } from "@/components/Modal";
import { createEvent } from "@/lib/actions";

const KINDS = [["fun", "Fun Friday"], ["wellness", "Wellness"], ["learning", "Learning"], ["townhall", "Town hall"], ["celebration", "Celebration"]] as const;

export function AddEvent({ today }: { today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", kind: "fun" as (typeof KINDS)[number][0], date: today, time: "16:00", location: "", description: "" });
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const input = "mt-1.5 min-h-11 w-full rounded-xl border border-line px-3 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100";
  const save = () => start(async () => {
    const r = await createEvent(f);
    if (!r.ok) return setErr(r.error ?? "");
    setOpen(false); setErr(""); setF({ ...f, title: "", location: "", description: "" }); router.refresh();
  });
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-pine-800 px-4 font-semibold text-white hover:bg-pine-700"><Plus size={16} />Add event</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add to the culture calendar">
        <div className="flex flex-col gap-3">
          <label className="text-sm font-medium">What's happening<input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Fun Friday: board games" /></label>
          <div className="flex flex-wrap gap-2">{KINDS.map(([k, l]) => <button key={k} onClick={() => setF({ ...f, kind: k })} className={clsx("min-h-10 rounded-xl border px-3 text-sm font-medium", f.kind === k ? "border-pine-800 bg-pine-800 text-white" : "border-line")}>{l}</button>)}</div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">Date<input type="date" min={today} className={input} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
            <label className="text-sm font-medium">Time<input type="time" className={input} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></label>
          </div>
          <label className="text-sm font-medium">Where<input className={input} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="e.g. 3rd floor lounge or Teams" /></label>
          <label className="text-sm font-medium">Short note<textarea rows={2} className={clsx(input, "py-2")} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          {err && <p className="text-sm text-danger" role="alert">{err}</p>}
          <p className="text-xs text-muted">On the day, the system posts it in Teams #general at 9:00am.</p>
          <button disabled={pending} onClick={save} className="min-h-12 rounded-xl bg-saffron-400 font-semibold text-pine-950 disabled:opacity-60">{pending ? "Saving…" : "Add event"}</button>
        </div>
      </Modal>
    </>
  );
}
