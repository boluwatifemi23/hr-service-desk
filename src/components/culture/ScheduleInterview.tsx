"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarPlus } from "lucide-react";
import { scheduleInterview } from "@/lib/actions";

export function ScheduleInterview({ people, today }: { people: { id: string; name: string; title: string }[]; today: string }) {
  const router = useRouter();
  const [f, setF] = useState({ candidate: "", email: "", role: "", date: today, time: "10:00", minutes: 45, location: "Teams meeting" });
  const [panel, setPanel] = useState<string[]>(["e-amaka"]);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  const field = "mt-1.5 min-h-11 w-full rounded-xl border border-line px-3 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100";
  const go = () => start(async () => {
    const r = await scheduleInterview({ ...f, panel });
    if (!r.ok) return setMsg({ ok: false, t: r.error ?? "" });
    setMsg({ ok: true, t: `Invites sent to ${f.candidate} and ${panel.length} panel member${panel.length === 1 ? "" : "s"}. Reminders go out the day before.` });
    setF({ ...f, candidate: "", email: "" }); router.refresh();
  });
  const matches = people.filter((p) => !panel.includes(p.id) && q && p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5);
  return (
    <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold">Schedule an interview</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Candidate<input className={field} value={f.candidate} onChange={(e) => setF({ ...f, candidate: e.target.value })} placeholder="Full name" /></label>
        <label className="text-sm font-medium">Candidate's email<input type="email" className={field} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="name@email.com" /></label>
        <label className="text-sm font-medium sm:col-span-2">Role<input className={field} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="e.g. Sales Executive" /></label>
        <label className="text-sm font-medium">Date<input type="date" min={today} className={field} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        <label className="text-sm font-medium">Time<input type="time" className={field} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[30, 45, 60].map((m) => <button key={m} onClick={() => setF({ ...f, minutes: m })} className={clsx("min-h-10 rounded-xl border px-3 text-sm font-medium", f.minutes === m ? "border-pine-800 bg-pine-800 text-white" : "border-line")}>{m} min</button>)}
        {["Teams meeting", "Meeting room 1", "Meeting room 2"].map((l) => <button key={l} onClick={() => setF({ ...f, location: l })} className={clsx("min-h-10 rounded-xl border px-3 text-sm font-medium", f.location === l ? "border-saffron-400 bg-saffron-100" : "border-line")}>{l}</button>)}
      </div>
      <div className="mt-4">
        <p className="text-sm font-medium">Panel</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {panel.map((id) => <button key={id} onClick={() => setPanel(panel.filter((x) => x !== id))} className="min-h-9 rounded-full bg-pine-50 px-3 text-sm font-medium text-pine-700">{people.find((p) => p.id === id)?.name} ×</button>)}
        </div>
        <div className="relative mt-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add someone to the panel…" className={field} aria-label="Add panel member" />
          {matches.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
              {matches.map((p) => <li key={p.id}><button onClick={() => { setPanel([...panel, p.id]); setQ(""); }} className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm hover:bg-paper"><span className="font-medium">{p.name}</span><span className="text-muted">{p.title}</span></button></li>)}
            </ul>
          )}
        </div>
      </div>
      {msg && <p role="status" className={clsx("mt-3 text-sm font-semibold", msg.ok ? "text-pine-700" : "text-danger")}>{msg.t}</p>}
      <button onClick={go} disabled={pending} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-saffron-400 font-semibold text-pine-950 disabled:opacity-60"><CalendarPlus size={18} />{pending ? "Sending invites…" : "Send Outlook invites"}</button>
    </div>
  );
}
