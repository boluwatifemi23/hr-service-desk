"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Bell, CalendarClock, Mail, MessagesSquare, Send } from "lucide-react";
import { sendAnnouncement } from "@/lib/actions";

type Dept = { id: string; name: string; count: number };

export function Composer({ depts, total, now }: { depts: Dept[]; total: number; now: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [aud, setAud] = useState<string[]>(["all"]);
  const [ch, setCh] = useState<string[]>(["email", "teams", "app"]);
  const [later, setLater] = useState(false);
  const [at, setAt] = useState(now.slice(0, 10) + "T09:00");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const reach = useMemo(() => (aud.includes("all") ? total : depts.filter((d) => aud.includes(d.id)).reduce((s, d) => s + d.count, 0)), [aud, depts, total]);

  const toggleAud = (id: string) => setAud((a) => (id === "all" ? ["all"] : a.includes(id) ? (a.filter((x) => x !== id && x !== "all").length ? a.filter((x) => x !== id && x !== "all") : ["all"]) : [...a.filter((x) => x !== "all"), id]));
  const toggleCh = (id: string) => setCh((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const send = () => start(async () => {
    const r = await sendAnnouncement({ title, body, audience: aud, channels: ch, sendAt: later ? at : undefined });
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "" });
    setMsg({ ok: true, text: r.scheduled ? `Scheduled. It goes out ${at.replace("T", " at ")}.` : `Sent to ${r.reach} people.` });
    setTitle(""); setBody(""); router.refresh();
  });
  const field = "w-full rounded-xl border border-line px-3.5 outline-none transition focus:border-pine-500 focus:ring-4 focus:ring-pine-100";
  const CH = [["email", "Outlook email", Mail], ["teams", "Teams post", MessagesSquare], ["app", "In-app", Bell]] as const;

  return (
    <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold">New announcement</h2>
      <div className="mt-4 flex flex-col gap-4">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title, e.g. Office closed on Monday" className={clsx(field, "min-h-12 text-[15px] font-semibold")} aria-label="Title" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Write it the way you'd say it…" className={clsx(field, "py-3")} aria-label="Message" />
        <div>
          <p className="text-sm font-medium">Who gets it</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[{ id: "all", name: "Everyone", count: total }, ...depts].map((d) => (
              <button key={d.id} onClick={() => toggleAud(d.id)} className={clsx("min-h-10 rounded-xl border px-3 text-sm font-medium transition", aud.includes(d.id) ? "border-pine-800 bg-pine-800 text-white" : "border-line hover:border-pine-300")}>
                {d.name} <span className="font-normal">· {d.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">How</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CH.map(([id, l, I]) => (
              <button key={id} onClick={() => toggleCh(id)} className={clsx("inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition", ch.includes(id) ? "border-saffron-400 bg-saffron-100" : "border-line")}><I size={15} />{l}</button>
            ))}
          </div>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={later} onChange={(e) => setLater(e.target.checked)} className="h-5 w-5 accent-[#0b3832]" />
          <CalendarClock size={16} /> Schedule for later
          {later && <input type="datetime-local" value={at} min={now} onChange={(e) => setAt(e.target.value)} className="min-h-10 rounded-lg border border-line px-2" />}
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper p-4">
          <p className="text-sm text-muted">Reaches <motion.span key={reach} initial={{ scale: 1.6, color: "#d2740b" }} animate={{ scale: 1, color: "#13211f" }} className="inline-block font-display text-2xl font-semibold tabular">{reach}</motion.span> people</p>
          <motion.button whileTap={{ scale: 0.96 }} disabled={pending} onClick={send} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-saffron-400 px-6 font-semibold text-pine-950 disabled:opacity-60">
            <Send size={17} />{pending ? "Sending…" : later ? "Schedule" : "Send now"}
          </motion.button>
        </div>
        <AnimatePresence>{msg && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className={clsx("text-sm font-semibold", msg.ok ? "text-pine-700" : "text-danger")}>{msg.text}</motion.p>}</AnimatePresence>
      </div>
    </div>
  );
}
