"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Cake, Mail, Network, Search, X } from "lucide-react";
import { Avatar } from "@/components/ui";

export type Person = { id: string; name: string; title: string; email: string; dept: string; deptId: string; managerId: string | null; startDate: string; birthday: string; role: string; annualLeft: number; onLeave: boolean; isNew: boolean };

export function People({ people, depts, initialQ = "" }: { people: Person[]; depts: { id: string; name: string }[]; initialQ?: string }) {
  const [q, setQ] = useState(initialQ);
  const [d, setD] = useState("all");
  const [view, setView] = useState<"cards" | "chart">("cards");
  const [sel, setSel] = useState<Person | null>(null);
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const shown = people.filter((p) => (d === "all" || p.deptId === d) && (!q || `${p.name} ${p.title} ${p.dept}`.toLowerCase().includes(q.toLowerCase())));
  const reports = (id: string) => people.filter((p) => p.managerId === id);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-2xl border border-line bg-white px-4">
          <Search size={18} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, job or department" aria-label="Search people" className="min-h-12 w-full bg-transparent outline-none" />
          {q && <button onClick={() => setQ("")} aria-label="Clear"><X size={16} /></button>}
        </label>
        <div className="flex rounded-2xl border border-line bg-white p-1">
          {(["cards", "chart"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={clsx("relative min-h-10 rounded-xl px-4 text-sm font-semibold", view === v ? "text-pine-950" : "text-muted")}>{view === v && <motion.span layoutId="dir-view" className="absolute inset-0 rounded-xl bg-saffron-400" />}<span className="relative">{v === "cards" ? "People" : "Org chart"}</span></button>)}
        </div>
      </div>
      <nav className="-mt-1 flex gap-2 overflow-x-auto pb-1" aria-label="Departments">
        {[{ id: "all", name: "Everyone" }, ...depts].map((x) => {
          const n = x.id === "all" ? people.length : people.filter((p) => p.deptId === x.id).length;
          return <button key={x.id} onClick={() => setD(x.id)} className={clsx("min-h-10 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition", d === x.id ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white hover:border-pine-300")}>{x.name} <span className="opacity-60">{n}</span></button>;
        })}
      </nav>

      {view === "cards" ? (
        <motion.ul layout className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {shown.map((p) => (
              <motion.li layout key={p.id} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 380, damping: 30 }}>
                <button onClick={() => setSel(p)} className="group flex h-full w-full flex-col gap-3 rounded-2xl border border-line bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-pine-300 hover:shadow-lg">
                  <div className="flex items-center gap-3"><Avatar name={p.name} size={44} /><div className="min-w-0"><p className="truncate font-semibold">{p.name}</p><p className="truncate text-sm text-muted">{p.title}</p></div></div>
                  <div className="mt-auto flex flex-wrap gap-1.5 text-xs">
                    <span className="rounded-full bg-paper px-2.5 py-1">{p.dept}</span>
                    {p.onLeave && <span className="rounded-full bg-saffron-100 px-2.5 py-1 font-semibold text-saffron-800">On leave</span>}
                    {p.isNew && <span className="rounded-full bg-pine-50 px-2.5 py-1 font-semibold text-pine-700">New</span>}
                  </div>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {!shown.length && <li className="col-span-full py-16 text-center text-muted">Nobody matches “{q}”.</li>}
        </motion.ul>
      ) : (
        <div className="flex flex-col gap-4">
          {(d === "all" ? depts : depts.filter((x) => x.id === d)).map((dept) => {
            const team = people.filter((p) => p.deptId === dept.id);
            const heads = team.filter((p) => !p.managerId || byId.get(p.managerId)?.deptId !== dept.id);
            return (
              <div key={dept.id} className="overflow-x-auto rounded-2xl border border-line bg-white p-5">
                <p className="mb-4 flex items-center gap-2 font-display text-lg font-semibold"><Network size={18} className="text-saffron-500" />{dept.name}</p>
                <div className="flex flex-wrap gap-8">
                  {heads.map((h) => <Branch key={h.id} p={h} reports={reports} onPick={setSel} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {sel && (
          <div className="fixed inset-0 z-[60] flex justify-end">
            <motion.div className="absolute inset-0 bg-pine-950/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(null)} />
            <motion.aside role="dialog" aria-label={sel.name} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }} className="relative h-full w-full overflow-y-auto bg-white sm:w-[420px]">
              <div className="bg-pine-800 px-6 pb-8 pt-5 text-white">
                <button onClick={() => setSel(null)} aria-label="Close" className="ml-auto grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10"><X size={18} /></button>
                <Avatar name={sel.name} size={72} />
                <p className="mt-3 font-display text-2xl font-semibold">{sel.name}</p>
                <p className="text-pine-100">{sel.title} · {sel.dept}</p>
              </div>
              <div className="flex flex-col gap-5 p-6">
                <a href={`mailto:${sel.email}`} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-4 font-medium hover:border-pine-300"><Mail size={17} />{sel.email}</a>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-paper p-3"><p className="text-muted">Joined</p><p className="font-semibold">{sel.startDate}</p></div>
                  <div className="rounded-xl bg-paper p-3"><p className="flex items-center gap-1 text-muted"><Cake size={14} />Birthday</p><p className="font-semibold">{new Date(`2027-${sel.birthday}T00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}</p></div>
                  <div className="col-span-2 rounded-xl bg-paper p-3"><p className="text-muted">Annual leave left</p><p className="font-display text-2xl font-semibold">{sel.annualLeft} days</p>{sel.onLeave && <p className="text-saffron-700">On leave today</p>}</div>
                </div>
                {sel.managerId && byId.get(sel.managerId) && <div><p className="mb-2 text-sm text-muted">Reports to</p><button onClick={() => setSel(byId.get(sel.managerId!)!)} className="flex w-full items-center gap-3 rounded-xl border border-line p-3 text-left hover:border-pine-300"><Avatar name={byId.get(sel.managerId)!.name} size={34} /><span><b>{byId.get(sel.managerId)!.name}</b><br /><span className="text-sm text-muted">{byId.get(sel.managerId)!.title}</span></span></button></div>}
                {!!reports(sel.id).length && <div><p className="mb-2 text-sm text-muted">Team ({reports(sel.id).length})</p><div className="flex flex-col gap-2">{reports(sel.id).map((r) => <button key={r.id} onClick={() => setSel(r)} className="flex items-center gap-3 rounded-xl border border-line p-2.5 text-left hover:border-pine-300"><Avatar name={r.name} size={30} /><span className="text-sm"><b>{r.name}</b> · {r.title}</span></button>)}</div></div>}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Branch({ p, reports, onPick, depth = 0 }: { p: Person; reports: (id: string) => Person[]; onPick: (p: Person) => void; depth?: number }) {
  const kids = depth < 4 ? reports(p.id).filter((k) => k.deptId === p.deptId) : [];
  return (
    <div className="flex flex-col items-start">
      <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: depth * 0.08 }} onClick={() => onPick(p)} className={clsx("flex min-w-[210px] items-center gap-3 rounded-xl border p-2.5 text-left transition hover:border-pine-300", depth === 0 ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white")}>
        <Avatar name={p.name} size={32} /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{p.name}</span><span className={clsx("block truncate text-xs", depth === 0 ? "text-pine-100" : "text-muted")}>{p.title}</span></span>
      </motion.button>
      {!!kids.length && (
        <div className="ml-5 mt-2 flex flex-col gap-2 border-l-2 border-saffron-300 pl-5">
          {kids.map((k) => <div key={k.id} className="relative before:absolute before:-left-5 before:top-6 before:h-0.5 before:w-5 before:bg-saffron-300"><Branch p={k} reports={reports} onPick={onPick} depth={depth + 1} /></div>)}
        </div>
      )}
    </div>
  );
}
