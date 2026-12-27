"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { createSurvey } from "@/lib/actions";

export function NewSurvey({ defaults, now }: { defaults: string[]; now: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("February pulse");
  const [qs, setQs] = useState(defaults);
  const [close, setClose] = useState(now.slice(0, 8) + "28T17:00");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const go = () => start(async () => {
    const r = await createSurvey({ title, questions: qs, closeAt: close });
    if (!r.ok) return setErr(r.error ?? "");
    setOpen(false); router.refresh();
  });
  const f = "min-h-11 w-full rounded-xl border border-line px-3 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100";
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-pine-800 px-4 font-semibold text-white"><Plus size={16} />New pulse survey</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Start a pulse survey">
        <div className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
          <label className="text-sm font-medium">Title<input className={f + " mt-1.5"} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <p className="text-sm font-medium">Questions (3 to 5, answered on a 1–5 scale)</p>
          {qs.map((q, i) => (
            <div key={i} className="flex gap-2">
              <input className={f} value={q} onChange={(e) => setQs(qs.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`Question ${i + 1}`} />
              {qs.length > 3 && <button onClick={() => setQs(qs.filter((_, j) => j !== i))} aria-label="Remove question" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line"><X size={16} /></button>}
            </div>
          ))}
          {qs.length < 5 && <button onClick={() => setQs([...qs, ""])} className="min-h-10 self-start rounded-lg px-2 text-sm font-semibold text-pine-700">+ Add a question</button>}
          <label className="text-sm font-medium">Closes<input type="datetime-local" className={f + " mt-1.5"} value={close} min={now} onChange={(e) => setClose(e.target.value)} /></label>
          <p className="text-xs text-muted">Answers are anonymous. Department results only show once 3 or more people in it have answered. Opening this closes the current survey and invites everyone by Teams and in-app.</p>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          <button onClick={go} disabled={pending} className="min-h-12 rounded-xl bg-saffron-400 font-semibold text-pine-950 disabled:opacity-60">{pending ? "Opening…" : "Open survey"}</button>
        </div>
      </Modal>
    </>
  );
}
