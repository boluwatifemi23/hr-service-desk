"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { giveShoutout } from "@/lib/actions";
import { Avatar } from "@/components/ui";

export function GiveShoutout({ people, values }: { people: { id: string; name: string; title: string }[]; values: readonly string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [to, setTo] = useState<{ id: string; name: string } | null>(null);
  const [value, setValue] = useState(values[0]);
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const matches = people.filter((p) => q && p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5);
  const send = () => start(async () => {
    if (!to) return setErr("Pick a colleague.");
    const r = await giveShoutout({ toId: to.id, value, message });
    if (!r.ok) return setErr(r.error ?? "");
    setSent(true); setErr(""); setMessage(""); setTo(null); router.refresh();
    setTimeout(() => setSent(false), 3500);
  });
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Heart size={20} className="text-saffron-500" />Give a shout-out</h2>
      <p className="mt-1 text-sm text-muted">Thank someone for something specific. It's posted in Teams #shout-outs.</p>
      <div className="mt-4 flex flex-col gap-3">
        {to ? (
          <button onClick={() => setTo(null)} className="flex min-h-12 items-center gap-3 rounded-xl bg-pine-50 px-3 text-left"><Avatar name={to.name} size={32} /><span className="flex-1 font-semibold">{to.name}</span><span className="text-sm text-muted">Change</span></button>
        ) : (
          <div className="relative">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Who do you want to thank?" aria-label="Colleague" className="min-h-12 w-full rounded-xl border border-line px-3.5 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100" />
            {matches.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
                {matches.map((p) => <li key={p.id}><button onClick={() => { setTo(p); setQ(""); }} className="flex min-h-12 w-full items-center gap-3 px-3 text-left hover:bg-paper"><Avatar name={p.name} size={28} /><span className="font-medium">{p.name}</span><span className="ml-auto text-xs text-muted">{p.title}</span></button></li>)}
              </ul>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">{values.map((v) => <button key={v} onClick={() => setValue(v)} className={clsx("min-h-10 rounded-xl border px-3 text-sm font-medium", value === v ? "border-saffron-400 bg-saffron-100" : "border-line")}>{v}</button>)}</div>
        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What did they do?" className="w-full rounded-xl border border-line p-3.5 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100" aria-label="Message" />
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <button onClick={send} disabled={pending} className="min-h-12 rounded-2xl bg-pine-800 font-semibold text-white disabled:opacity-60">{pending ? "Posting…" : "Post shout-out"}</button>
      </div>
      <AnimatePresence>
        {sent && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-pine-900/95 text-center text-white">
            <div>
              <motion.p initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }} className="text-6xl">🎉</motion.p>
              <p className="mt-3 font-display text-2xl font-semibold">Shout-out posted</p>
              <p className="text-pine-200">They'll see it on their phone right away.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
