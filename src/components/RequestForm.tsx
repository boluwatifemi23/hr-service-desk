"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowLeft, ArrowRight, Banknote, Building2, CalendarDays, Check, CreditCard, FileText, Globe2, HeartPulse, IdCard, PartyPopper, Receipt,
} from "lucide-react";
import { createRequest } from "@/lib/actions";
import { HOLIDAYS, isWorkingDay, parse } from "@/lib/time";

type Field = { key: string; label: string; kind: "text" | "date" | "select" | "textarea"; options?: string[]; placeholder?: string; optional?: boolean };
type TypeDef = { type: string; icon: typeof FileText; blurb: string; route: string; fields: Field[]; doc?: { label: string; required: (v: Record<string, string>) => boolean } };

const TYPES: TypeDef[] = [
  { type: "Annual leave", icon: CalendarDays, blurb: "Time off you plan ahead", route: "Manager, then HR", fields: [
    { key: "Cover", label: "Who covers your work", kind: "text", placeholder: "e.g. David Okon" },
    { key: "Note (optional)", label: "Note for your manager", kind: "textarea", optional: true, placeholder: "Anything they should know" },
  ] },
  { type: "Sick leave", icon: HeartPulse, blurb: "Days off when you are unwell", route: "Manager, then HR", fields: [
    { key: "Note (optional)", label: "Anything HR should know", kind: "textarea", optional: true },
  ], doc: { label: "I'll upload a doctor's note later", required: () => false } },
  { type: "Employment letter", icon: FileText, blurb: "Confirms you work here", route: "HR only", fields: [
    { key: "Addressed to", label: "Who is it addressed to", kind: "text", placeholder: "e.g. To whom it may concern" },
    { key: "Purpose", label: "What is it for", kind: "text", placeholder: "e.g. Apartment rental" },
  ] },
  { type: "Bank letter", icon: Banknote, blurb: "For a loan, mortgage or account", route: "HR only", fields: [
    { key: "Addressed to", label: "Bank and branch", kind: "text", placeholder: "e.g. Zenith Bank, Ikeja branch" },
    { key: "Purpose", label: "What is it for", kind: "text", placeholder: "e.g. Mortgage application" },
    { key: "Include salary", label: "Include your salary?", kind: "select", options: ["Yes, gross monthly", "Yes, net monthly", "No"] },
    { key: "Needed by", label: "Needed by", kind: "date" },
  ] },
  { type: "Embassy letter", icon: Globe2, blurb: "Supports a visa application", route: "HR only", fields: [
    { key: "Embassy", label: "Embassy or visa centre", kind: "text", placeholder: "e.g. UK Visa Application Centre" },
    { key: "Travel dates", label: "Travel dates", kind: "text", placeholder: "e.g. 10–24 Feb 2027" },
    { key: "Purpose", label: "Reason for travel", kind: "select", options: ["Holiday", "Business", "Family visit", "Conference"] },
  ] },
  { type: "Record update: bank details", icon: CreditCard, blurb: "Change where your salary goes", route: "HR only", fields: [
    { key: "New bank", label: "New bank", kind: "text", placeholder: "e.g. GTBank" },
    { key: "Account ending", label: "Last 4 digits of the account", kind: "text", placeholder: "e.g. 4417" },
  ], doc: { label: "I'll upload proof of account later", required: () => false } },
  { type: "ID card replacement", icon: IdCard, blurb: "Lost, damaged or new name", route: "HR only", fields: [
    { key: "Reason", label: "What happened", kind: "select", options: ["Lost", "Damaged", "Name change"] },
  ], doc: { label: "I'll upload the police report later", required: (v) => v.Reason === "Lost" } },
  { type: "Payslip query", icon: Receipt, blurb: "Something looks wrong on a payslip", route: "HR, then Payroll", fields: [
    { key: "Month", label: "Which payslip", kind: "select", options: ["December 2026", "November 2026", "October 2026"] },
    { key: "Issue", label: "What looks wrong", kind: "textarea", placeholder: "e.g. Overtime for 14 December is missing" },
  ] },
];

const ease = [0.22, 1, 0.36, 1] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const nice = (d: string) => (d ? `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}` : "");

function workingDays(a: string, b: string) {
  if (!a || !b || b < a) return 0;
  let n = 0;
  const d = parse(a + "T09:00");
  const end = parse(b + "T09:00").getTime();
  while (d.getTime() <= end) {
    if (isWorkingDay(d)) n++;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return n;
}

export function RequestForm({ now, balances, firstName, preset }: { now: string; balances: { type: string; left: number; entitled: number }[]; firstName: string; preset?: string }) {
  const router = useRouter();
  const initial = TYPES.find((t) => t.type === preset) ?? null;
  const [step, setStep] = useState(initial ? 1 : 0);
  const [dir, setDir] = useState(1);
  const [def, setDef] = useState<TypeDef | null>(initial);
  const [vals, setVals] = useState<Record<string, string>>(initial ? Object.fromEntries(initial.fields.map((f) => [f.key, f.options ? f.options[0] : ""])) : {});
  const [later, setLater] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const today = now.slice(0, 10);
  const isLeave = def?.type.includes("leave") ?? false;
  const days = useMemo(() => workingDays(from, to), [from, to]);
  const bal = balances.find((b) => b.type === def?.type);
  const holidaysIn = HOLIDAYS.filter((h) => from && to && h >= from && h <= to).length;

  const go = (n: number) => { setDir(n > step ? 1 : -1); setError(""); setStep(n); };
  const choose = (t: TypeDef) => { setDef(t); setVals(Object.fromEntries(t.fields.map((f) => [f.key, f.options ? f.options[0] : ""]))); setLater(false); setFrom(""); setTo(""); go(1); };

  const title = def ? (isLeave ? `${def.type}, ${days} day${days === 1 ? "" : "s"}` : def.type) : "";
  const docNeeded = def?.doc ? def.doc.required(vals) || later : false;

  const check = () => {
    if (!def) return false;
    const missing = def.fields.filter((f) => !f.optional && !String(vals[f.key] ?? "").trim()).map((f) => f.label);
    if (isLeave && (!from || !to)) missing.unshift("Dates");
    if (missing.length) return setError(`Please fill in: ${missing.join(", ")}.`), false;
    if (isLeave && days < 1) return setError("Those dates have no working days in them."), false;
    if (isLeave && bal && days > bal.left) return setError(`You have ${bal.left} days left, so ${days} days can't be requested.`), false;
    if (def.type === "Record update: bank details" && !/^\d{4}$/.test(vals["Account ending"] ?? "")) return setError("Enter exactly the last 4 digits."), false;
    return true;
  };

  const submit = () =>
    start(async () => {
      if (!def) return;
      const details: Record<string, string> = { ...vals };
      for (const f of def.fields) if (f.kind === "date" && details[f.key]) details[f.key] = nice(details[f.key]);
      if (isLeave) { details.Dates = from === to ? nice(from) : `${nice(from)} – ${nice(to)}`; details._from = from; details._to = to; }
      const r = await createRequest({ type: def.type, title, details, missingDocs: docNeeded, days: isLeave ? days : undefined });
      if (!r.ok) return setError(r.error);
      setDone(r.id);
      router.refresh();
    });

  const field = (f: Field) => {
    const base = "mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] outline-none transition focus:border-pine-500 focus:ring-4 focus:ring-pine-100";
    const v = vals[f.key] ?? "";
    const set = (x: string) => setVals((s) => ({ ...s, [f.key]: x }));
    return (
      <label key={f.key} className="block">
        <span className="text-sm font-medium">{f.label}{f.optional && <span className="font-normal text-muted"> (optional)</span>}</span>
        {f.kind === "textarea" ? <textarea rows={3} value={v} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} className={clsx(base, "py-3")} />
          : f.kind === "select" ? (
            <div className="mt-1.5 flex flex-wrap gap-2">
              {f.options!.map((o) => (
                <button type="button" key={o} onClick={() => set(o)} className={clsx("min-h-11 rounded-xl border px-4 text-sm font-medium transition", v === o ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white hover:border-pine-300")}>{o}</button>
              ))}
            </div>
          ) : <input type={f.kind} min={f.kind === "date" ? today : undefined} value={v} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} className={clsx(base, "min-h-12")} inputMode={f.key === "Account ending" ? "numeric" : undefined} maxLength={f.key === "Account ending" ? 4 : undefined} />}
      </label>
    );
  };

  if (done) {
    return (
      <div className="mx-auto grid max-w-lg place-items-center py-10 text-center">
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} className="relative grid h-24 w-24 place-items-center rounded-full bg-saffron-400 text-pine-950">
          <PartyPopper size={40} />
          {Array.from({ length: 14 }).map((_, i) => (
            <motion.span key={i} className={clsx("absolute h-2 w-2 rounded-sm", i % 2 ? "bg-pine-600" : "bg-saffron-500")}
              initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
              animate={{ x: Math.cos((i / 14) * Math.PI * 2) * 90, y: Math.sin((i / 14) * Math.PI * 2) * 90, opacity: 0, rotate: 180 }}
              transition={{ duration: 1.1, ease: "easeOut", delay: 0.15 }} />
          ))}
        </motion.div>
        <motion.h1 initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="mt-6 font-display text-3xl font-semibold tracking-tight">Sent. It's already moving.</motion.h1>
        <motion.p initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="mt-2 text-muted">
          Your reference is <span className="font-mono font-semibold text-ink">{done}</span>. It went straight to {def?.route.startsWith("Manager") ? "your manager" : "HR"}, and you'll get an update at each step.
        </motion.p>
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/ess/requests?new=${done}`} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-pine-800 px-5 font-semibold text-white">Track it <ArrowRight size={16} /></Link>
          <button onClick={() => { setDone(null); setDef(null); go(0); }} className="min-h-12 rounded-2xl border border-line bg-white px-5 font-semibold">Make another request</button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center gap-3">
        {step > 0 && <button onClick={() => go(step - 1)} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white" aria-label="Back"><ArrowLeft size={18} /></button>}
        <div className="flex-1">
          <p className="text-sm text-muted">Step {step + 1} of 3</p>
          <div className="mt-2 flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                <motion.div className="h-full bg-saffron-400" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.5, ease }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.35, ease }}>
          {step === 0 && (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">What do you need, {firstName}?</h1>
              <p className="mt-2 text-muted">Pick one. The form only asks what HR needs for that request.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {TYPES.map((t, i) => (
                  <motion.button key={t.type} onClick={() => choose(t)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, ease }}
                    className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-pine-800 hover:shadow-lg">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-pine-50 text-pine-700 transition group-hover:rotate-[-6deg] group-hover:bg-saffron-400 group-hover:text-pine-950"><t.icon size={22} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t.type}</span>
                      <span className="block text-sm text-muted">{t.blurb}</span>
                    </span>
                    <ArrowRight size={18} className="text-muted transition group-hover:translate-x-1 group-hover:text-pine-800" />
                  </motion.button>
                ))}
              </div>
            </>
          )}

          {step === 1 && def && (
            <>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-saffron-400 text-pine-950"><def.icon size={22} /></span>
                <div>
                  <h1 className="font-display text-3xl font-semibold tracking-tight">{def.type}</h1>
                  <p className="text-sm text-muted"><Building2 size={13} className="mr-1 inline" />Goes to: {def.route}</p>
                </div>
              </div>
              <div className="mt-6 flex flex-col gap-5 rounded-3xl border border-line bg-white p-5 sm:p-6">
                {isLeave && (
                  <div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block"><span className="text-sm font-medium">First day off</span>
                        <input type="date" min={today} value={from} onChange={(e) => { setFrom(e.target.value); if (!to || e.target.value > to) setTo(e.target.value); }} className="mt-1.5 min-h-12 w-full rounded-xl border border-line px-3.5 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100" />
                      </label>
                      <label className="block"><span className="text-sm font-medium">Last day off</span>
                        <input type="date" min={from || today} value={to} onChange={(e) => setTo(e.target.value)} className="mt-1.5 min-h-12 w-full rounded-xl border border-line px-3.5 outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-100" />
                      </label>
                    </div>
                    {bal && from && to && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-paper p-3 text-sm">
                        <motion.span key={days} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-display text-2xl font-semibold tabular text-pine-800">{days}</motion.span>
                        <span className="text-muted">working day{days === 1 ? "" : "s"}{holidaysIn ? `, public holiday skipped` : ""} · weekends don't count</span>
                        <span className={clsx("ml-auto rounded-full px-3 py-1 font-semibold", days > bal.left ? "bg-red-50 text-danger" : "bg-pine-50 text-pine-700")}>{bal.left - days} of {bal.entitled} left after</span>
                      </div>
                    )}
                  </div>
                )}
                {def.fields.map(field)}
                {def.doc && (
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-saffron-50 px-3 text-sm">
                    <input type="checkbox" checked={def.doc.required(vals) || later} disabled={def.doc.required(vals)} onChange={(e) => setLater(e.target.checked)} className="h-5 w-5 accent-[#0b3832]" />
                    <span>{def.doc.label}{def.doc.required(vals) ? " (required for a lost card)" : ""}. The system will remind you.</span>
                  </label>
                )}
              </div>
              {error && <motion.p initial={{ x: -8 }} animate={{ x: [8, -6, 4, 0] }} role="alert" className="mt-3 text-sm font-medium text-danger">{error}</motion.p>}
              <button onClick={() => check() && go(2)} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-pine-800 px-6 font-semibold text-white transition hover:bg-pine-700 sm:w-auto">
                Review <ArrowRight size={16} />
              </button>
            </>
          )}

          {step === 2 && def && (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight">Check and send</h1>
              <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
                <div className="flex items-center gap-3 bg-pine-900 p-5 text-white">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-saffron-400 text-pine-950"><def.icon size={20} /></span>
                  <div>
                    <p className="font-display text-xl font-semibold">{title}</p>
                    <p className="text-sm text-pine-200">Goes to {def.route}</p>
                  </div>
                </div>
                <dl className="divide-y divide-line">
                  {isLeave && <Row k="Dates" v={from === to ? nice(from) : `${nice(from)} – ${nice(to)}`} />}
                  {def.fields.filter((f) => String(vals[f.key] ?? "").trim()).map((f) => <Row key={f.key} k={f.label} v={f.kind === "date" ? nice(vals[f.key]) : vals[f.key]} />)}
                  {docNeeded && <Row k="Document" v="To follow; you'll get a reminder" />}
                </dl>
              </div>
              <ol className="mt-5 grid gap-2 text-sm text-muted sm:grid-cols-3">
                {["You get a reference straight away", def.route.startsWith("Manager") ? "Your manager is notified now" : "HR is notified now", "Reminders go out if it waits 2 working days"].map((t, i) => (
                  <li key={t} className="flex items-center gap-2 rounded-xl bg-white p-3 ring-1 ring-line"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pine-50 text-xs font-bold text-pine-700">{i + 1}</span>{t}</li>
                ))}
              </ol>
              {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
              <motion.button whileTap={{ scale: 0.97 }} onClick={submit} disabled={pending} className="mt-5 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-saffron-400 px-8 py-3.5 text-base font-semibold text-pine-950 transition hover:bg-saffron-300 disabled:opacity-60 sm:w-auto">
                {pending ? "Sending…" : <>Send request <Check size={18} /></>}
              </motion.button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid gap-1 px-5 py-3.5 sm:grid-cols-[180px_1fr]">
      <dt className="text-sm text-muted">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  );
}
