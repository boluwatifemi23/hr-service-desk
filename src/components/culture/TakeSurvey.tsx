"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { submitSurvey } from "@/lib/actions";

const FACES = [["😞", "Strongly disagree"], ["🙁", "Disagree"], ["😐", "Not sure"], ["🙂", "Agree"], ["😄", "Strongly agree"]];

export function TakeSurvey({ id, title, questions }: { id: number; title: string; questions: { id: string; text: string }[] }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const total = questions.length + 1;
  const pick = (v: number) => { setAnswers({ ...answers, [questions[i].id]: v }); setTimeout(() => setI((x) => x + 1), 280); };
  const send = () => start(async () => { const r = await submitSurvey(id, answers, comment); if (!r.ok) return setErr(r.error ?? ""); setDone(true); router.refresh(); });

  if (done) return (
    <div className="mx-auto grid max-w-md place-items-center py-16 text-center">
      <motion.p initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} className="text-7xl">💚</motion.p>
      <h1 className="mt-4 font-display text-3xl font-semibold">Thank you</h1>
      <p className="mt-2 text-muted">Your answers are anonymous. HR sees results by department only once 3 or more people in it have answered.</p>
      <Link href="/ess" className="mt-6 inline-flex min-h-12 items-center rounded-2xl bg-pine-800 px-6 font-semibold text-white">Back home</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center gap-3">
        {i > 0 ? <button onClick={() => setI(i - 1)} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white"><ArrowLeft size={18} /></button> : <Link href="/ess" aria-label="Close" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white"><ArrowLeft size={18} /></Link>}
        <div className="flex-1">
          <p className="text-sm text-muted">{title} · {Math.min(i + 1, total)} of {total}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200"><motion.div className="h-full bg-saffron-400" animate={{ width: `${(i / total) * 100}%` }} /></div>
        </div>
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted"><Lock size={12} />Anonymous: your name is never stored with your answers</p>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.3 }} className="mt-8">
          {i < questions.length ? (
            <>
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{questions[i].text}</h1>
              <div className="mt-8 grid grid-cols-5 gap-2">
                {FACES.map(([f, l], v) => (
                  <motion.button key={v} whileTap={{ scale: 0.9 }} whileHover={{ y: -4 }} onClick={() => pick(v + 1)} aria-label={l}
                    className={clsx("flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 bg-white p-2 transition", answers[questions[i].id] === v + 1 ? "border-saffron-400 bg-saffron-50" : "border-line")}>
                    <span className="text-3xl sm:text-4xl">{f}</span>
                    <span className="hidden text-center text-[11px] leading-tight text-muted sm:block">{l}</span>
                  </motion.button>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted sm:hidden"><span>Disagree</span><span>Agree</span></div>
            </>
          ) : (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight">Anything else you'd like HR to know?</h1>
              <textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Optional" className="mt-6 w-full rounded-2xl border border-line p-4 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100" />
              {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
              <button onClick={send} disabled={pending} className="mt-4 min-h-12 w-full rounded-2xl bg-saffron-400 font-semibold text-pine-950 disabled:opacity-60">{pending ? "Sending…" : "Send my answers"}</button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
