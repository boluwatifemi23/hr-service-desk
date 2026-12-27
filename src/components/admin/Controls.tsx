"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { addDepartment, changeRole, setDeptManager, setEscalateTo, setLeavePolicy, setM365, setSignatory, updateRoute } from "@/lib/actions";

function Saved({ show }: { show: boolean }) {
  return <AnimatePresence>{show && <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1 text-sm font-semibold text-pine-700"><Check size={15} />Saved</motion.span>}</AnimatePresence>;
}
function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; error?: string } | void>) => start(async () => {
    const r = await fn();
    if (r && !r.ok) { setErr(r.error ?? "Couldn't save."); return; }
    setErr(""); setOk(true); router.refresh(); setTimeout(() => setOk(false), 1800);
  });
  return { pending, ok, err, run };
}

function Stepper({ value, set, min, max, step = 0.5 }: { value: number; set: (n: number) => void; min: number; max: number; step?: number }) {
  return (
    <span className="inline-flex items-center rounded-xl border border-line">
      <button aria-label="Less" onClick={() => set(Math.max(min, value - step))} className="grid h-10 w-10 place-items-center"><Minus size={14} /></button>
      <span className="w-10 text-center font-semibold tabular">{value}</span>
      <button aria-label="More" onClick={() => set(Math.min(max, value + step))} className="grid h-10 w-10 place-items-center"><Plus size={14} /></button>
    </span>
  );
}

const STEPS = [["manager", "Manager"], ["hr", "HR"], ["payroll", "Payroll"]] as const;
export function RouteEditor({ type, steps, remind, escalate }: { type: string; steps: string[]; remind: number; escalate: number }) {
  const [s, setS] = useState(steps);
  const [r, setR] = useState(remind);
  const [e, setE] = useState(escalate);
  const { pending, ok, err, run } = useSave();
  const dirty = s.join() !== steps.join() || r !== remind || e !== escalate;
  return (
    <div className="flex flex-col gap-3 border-t border-line py-4 first:border-0 lg:flex-row lg:items-center">
      <p className="font-semibold lg:w-44 lg:shrink-0">{type}</p>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:w-[290px] lg:flex-nowrap">
        {STEPS.map(([k, l], i) => (
          <span key={k} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-muted">→</span>}
            <button disabled={k === "hr"} onClick={() => setS(s.includes(k) ? s.filter((x) => x !== k) : [...s, k])} className={clsx("min-h-9 rounded-full px-3 text-sm font-semibold transition", s.includes(k) ? "bg-pine-800 text-white" : "border border-dashed border-line text-muted")}>{l}</button>
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className="flex items-center gap-2">Remind after <Stepper value={r} set={setR} min={0.5} max={9} /> days</span>
        <span className="flex items-center gap-2">Escalate after <Stepper value={e} set={setE} min={1} max={10} /> days</span>
      </div>
      <div className="flex items-center gap-3 lg:ml-auto">
        <Saved show={ok} />
        {dirty && <button disabled={pending} onClick={() => run(() => updateRoute(type, s, r, e))} className="min-h-10 rounded-xl bg-saffron-400 px-4 text-sm font-semibold text-pine-950">Save</button>}
      </div>
      {err && <p className="text-sm text-danger lg:basis-full">{err}</p>}
    </div>
  );
}

export function SelectSave({ value, options, action, label }: { value: string; options: { value: string; label: string }[]; action: "escalate" | "role" | "dept"; label: string; target?: string } & { target?: string }) {
  return <SelectSaveInner value={value} options={options} action={action} label={label} />;
}
function SelectSaveInner({ value, options, action, label, target }: { value: string; options: { value: string; label: string }[]; action: "escalate" | "role" | "dept"; label: string; target?: string }) {
  const { pending, ok, err, run } = useSave();
  return (
    <span className="inline-flex items-center gap-2">
      <select aria-label={label} defaultValue={value} disabled={pending} onChange={(e) => {
        const v = e.target.value;
        run(() => (action === "escalate" ? setEscalateTo(v) : action === "role" ? changeRole(target!, v as "staff") : setDeptManager(target!, v)));
      }} className="min-h-10 rounded-xl border border-line bg-white px-3 text-sm">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Saved show={ok} />
      {err && <span className="text-xs text-danger">{err}</span>}
    </span>
  );
}
export function RoleSelect({ id, role, locked }: { id: string; role: string; locked: boolean }) {
  if (locked) return <span className="text-sm text-muted" title="Demo people keep their roles">{{ head_hr: "Head of HR", hr_admin: "HR admin", manager: "Manager", staff: "Staff" }[role]} · demo</span>;
  return <SelectSaveInner value={role} target={id} action="role" label="Role" options={[{ value: "staff", label: "Staff" }, { value: "manager", label: "Manager" }, { value: "hr_admin", label: "HR admin" }]} />;
}
export function DeptHead({ id, managerId, people }: { id: string; managerId: string; people: { value: string; label: string }[] }) {
  return <SelectSaveInner value={managerId} target={id} action="dept" label="Department head" options={[{ value: "", label: "No head yet" }, ...people]} />;
}

export function AddDept() {
  const [n, setN] = useState("");
  const { pending, ok, err, run } = useSave();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input value={n} onChange={(e) => setN(e.target.value)} placeholder="New department name" aria-label="New department name" className="min-h-11 rounded-xl border border-line px-3" />
      <button disabled={pending} onClick={() => run(async () => { const r = await addDepartment(n); if (r.ok) setN(""); return r; })} className="min-h-11 rounded-xl bg-pine-800 px-4 text-sm font-semibold text-white">Add department</button>
      <Saved show={ok} />{err && <span className="text-sm text-danger">{err}</span>}
    </div>
  );
}

export function LeavePolicy({ policy }: { policy: Record<string, number> }) {
  const [p, setP] = useState(policy);
  const { pending, ok, err, run } = useSave();
  return (
    <div className="flex flex-col gap-3">
      {Object.entries(p).map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3 rounded-xl bg-paper p-3">
          <span className="font-semibold">{k}</span>
          <span className="flex items-center gap-2 text-sm"><Stepper value={v} set={(n) => setP({ ...p, [k]: n })} min={0} max={60} step={1} /> days a year</span>
        </div>
      ))}
      <div className="flex items-center gap-3"><button disabled={pending} onClick={() => run(() => setLeavePolicy(p))} className="min-h-11 rounded-xl bg-saffron-400 px-5 font-semibold text-pine-950">Save leave policy</button><Saved show={ok} />{err && <span className="text-sm text-danger">{err}</span>}</div>
    </div>
  );
}

export function Signatory({ name, title }: { name: string; title: string }) {
  const [n, setN] = useState(name);
  const [t, setT] = useState(title);
  const { pending, ok, err, run } = useSave();
  const f = "mt-1.5 min-h-11 w-full rounded-xl border border-line px-3";
  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium">Signed by<input className={f} value={n} onChange={(e) => setN(e.target.value)} /></label>
      <label className="text-sm font-medium">Job title<input className={f} value={t} onChange={(e) => setT(e.target.value)} /></label>
      <div className="flex items-center gap-3"><button disabled={pending} onClick={() => run(() => setSignatory(n, t))} className="min-h-11 rounded-xl bg-saffron-400 px-5 font-semibold text-pine-950">Save</button><Saved show={ok} />{err && <span className="text-sm text-danger">{err}</span>}</div>
    </div>
  );
}

export function AppSwitch({ app, on }: { app: "outlook" | "teams" | "excel" | "sharepoint"; on: boolean }) {
  const [v, setV] = useState(on);
  const { pending, run } = useSave();
  return (
    <button role="switch" aria-checked={v} aria-label={`Turn ${app} ${v ? "off" : "on"}`} disabled={pending}
      onClick={() => { setV(!v); run(() => setM365(app, !v)); }}
      className={clsx("flex h-8 w-14 items-center rounded-full p-1 transition-colors", v ? "bg-pine-700" : "bg-stone-300")}>
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={clsx("h-6 w-6 rounded-full bg-white shadow", v ? "ml-auto" : "")} />
    </button>
  );
}
