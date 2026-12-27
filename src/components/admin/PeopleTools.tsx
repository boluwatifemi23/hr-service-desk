"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CheckCircle2, FileSpreadsheet, TriangleAlert, Upload, UserPlus } from "lucide-react";
import { importPeople, inviteUser, type PersonInput } from "@/lib/actions";
import { Modal } from "@/components/Modal";

type Opt = { value: string; label: string };
const HEAD = ["Full name", "Work email", "Job title", "Department", "Manager email", "Role", "Start date", "Birthday (MM-DD)"];

export function InviteUser({ depts, managers, today }: { depts: Opt[]; managers: Opt[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const f = "mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3";
  const submit = (fd: FormData) => start(async () => {
    const p: PersonInput = { name: String(fd.get("name")), email: String(fd.get("email")), title: String(fd.get("title")), departmentId: String(fd.get("dept")), managerId: String(fd.get("mgr")) || null, role: fd.get("role") as "staff", startDate: String(fd.get("start")), birthday: String(fd.get("bday")).slice(5) };
    const r = await inviteUser(p);
    if (!r.ok) return setErr(r.error ?? "");
    setErr(""); setDone(p.name); router.refresh();
  });
  return (
    <>
      <button onClick={() => { setOpen(true); setDone(""); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-saffron-400 px-4 text-sm font-semibold text-pine-950"><UserPlus size={16} />Invite user</button>
      <Modal open={open} onClose={() => setOpen(false)} title={done ? "Invitation sent" : "Invite someone"}>
        {done ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}><CheckCircle2 size={56} className="text-pine-700" /></motion.span>
            <p className="font-display text-xl font-semibold">{done} is set up</p>
            <ul className="text-left text-sm text-muted">
              <li>✓ Welcome email with a link to the People portal</li><li>✓ Onboarding checklist for HR, IT, Facilities and the manager</li><li>✓ Document list, all marked missing</li><li>✓ IT helpdesk asked in Teams to create the account</li>
            </ul>
            <button onClick={() => setOpen(false)} className="mt-2 min-h-11 rounded-xl bg-pine-800 px-5 font-semibold text-white">Done</button>
          </div>
        ) : (
          <form action={submit} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">Full name<input name="name" required className={f} placeholder="Ada Okafor" /></label>
            <label className="text-sm font-medium">Work email<input name="email" type="email" required className={f} placeholder="ada.okafor@northwind.ng" /></label>
            <label className="text-sm font-medium">Job title<input name="title" required className={f} /></label>
            <label className="text-sm font-medium">Department<select name="dept" className={f}>{depts.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select></label>
            <label className="text-sm font-medium">Manager<select name="mgr" className={f}><option value="">None</option>{managers.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select></label>
            <label className="text-sm font-medium">Role<select name="role" className={f}><option value="staff">Staff</option><option value="manager">Manager</option><option value="hr_admin">HR admin</option></select></label>
            <label className="text-sm font-medium">Start date<input name="start" type="date" required defaultValue={today} className={f} /></label>
            <label className="text-sm font-medium">Birthday<input name="bday" type="date" required className={f} /></label>
            {err && <p className="text-sm text-danger sm:col-span-2">{err}</p>}
            <button disabled={pending} className="min-h-11 rounded-xl bg-pine-800 font-semibold text-white sm:col-span-2">{pending ? "Setting up…" : "Send invitation"}</button>
          </form>
        )}
      </Modal>
    </>
  );
}

type Row = PersonInput & { problems: string[] };

export function ImportExcel({ depts, people }: { depts: Opt[]; people: { id: string; email: string }[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [file, setFile] = useState("");
  const [result, setResult] = useState<{ added: number; skipped: string[] } | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const template = async () => {
    const { default: writeExcelFile } = await import("write-excel-file/browser");
    await writeExcelFile([HEAD.map((h) => ({ value: h, fontWeight: "bold" as const, backgroundColor: "#0B3832", color: "#FFFFFF" })), ["Ada Okafor", "ada.okafor@northwind.ng", "Sales Executive", "Sales", "tunde.bakare@northwind.ng", "staff", "2027-02-01", "06-14"].map((v) => ({ value: v }))], { columns: HEAD.map(() => ({ width: 26 })) }).toFile("staff-import-template.xlsx");
  };

  const read = async (f: File) => {
    const { readSheet } = await import("read-excel-file/universal-single-thread");
    const data = (await readSheet(f)) as unknown[][];
    const [, ...body] = data;
    const byName = new Map(depts.map((d) => [d.label.toLowerCase(), d.value]));
    const byEmail = new Map(people.map((p) => [p.email.toLowerCase(), p.id]));
    const seen = new Set(people.map((p) => p.email.toLowerCase()));
    const out: Row[] = body.filter((r) => r.some((c) => c !== null && c !== "")).map((r) => {
      const c = (i: number) => (r[i] instanceof Date ? (r[i] as Date).toISOString().slice(0, 10) : String(r[i] ?? "").trim());
      const email = c(1).toLowerCase();
      const problems: string[] = [];
      if (c(0).split(/\s+/).length < 2) problems.push("full name");
      if (!/^\S+@\S+\.\S+$/.test(email)) problems.push("email");
      else if (seen.has(email)) problems.push("email already used");
      seen.add(email);
      const dept = byName.get(c(3).toLowerCase());
      if (!dept) problems.push(`department "${c(3)}"`);
      const mgr = c(4) ? byEmail.get(c(4).toLowerCase()) : undefined;
      if (c(4) && !mgr) problems.push("manager email");
      const role = (["staff", "manager", "hr_admin"].includes(c(5).toLowerCase()) ? c(5).toLowerCase() : "staff") as Row["role"];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c(6))) problems.push("start date");
      const bday = c(7).length === 10 ? c(7).slice(5) : c(7);
      if (!/^\d{2}-\d{2}$/.test(bday)) problems.push("birthday");
      return { name: c(0), email, title: c(2), departmentId: dept ?? "", managerId: mgr ?? null, role, startDate: c(6), birthday: bday, problems };
    });
    setFile(f.name); setRows(out); setResult(null);
  };

  const commit = () => start(async () => {
    const good = rows!.filter((r) => !r.problems.length).map(({ problems: _p, ...r }) => r);
    const r = await importPeople(good, file);
    setResult({ added: r.added ?? 0, skipped: [...rows!.filter((x) => x.problems.length).map((x) => `${x.name || "(no name)"}: ${x.problems.join(", ")}`), ...(r.skipped ?? [])] });
    router.refresh();
  });

  const ok = rows?.filter((r) => !r.problems.length).length ?? 0;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => input.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold hover:border-pine-300"><Upload size={16} />Import from Excel</button>
        <button onClick={template} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-pine-700 underline-offset-4 hover:underline"><FileSpreadsheet size={16} />Template</button>
        <input ref={input} type="file" accept=".xlsx" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ""; }} />
      </div>
      <Modal open={!!rows} onClose={() => setRows(null)} title={result ? "Import finished" : `Check ${file}`} wide>
        {result ? (
          <div className="flex flex-col gap-3">
            <p className="font-display text-2xl font-semibold">{result.added} {result.added === 1 ? "person" : "people"} added</p>
            <p className="text-sm text-muted">Each one got a welcome email, an onboarding checklist and a document list.</p>
            {!!result.skipped.length && <div className="rounded-xl bg-saffron-50 p-3 text-sm"><p className="font-semibold">Skipped {result.skipped.length}:</p><ul className="mt-1 list-disc pl-5">{result.skipped.map((s) => <li key={s}>{s}</li>)}</ul></div>}
            <button onClick={() => setRows(null)} className="min-h-11 rounded-xl bg-pine-800 font-semibold text-white">Done</button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm"><b>{ok}</b> ready to add{rows && rows.length - ok > 0 && <>, <b className="text-danger">{rows.length - ok}</b> need fixing and will be skipped</>}.</p>
            <div className="max-h-[50vh] overflow-auto rounded-xl border border-line">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="sticky top-0 bg-paper text-xs uppercase tracking-wider text-muted"><tr><th className="p-3"></th><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Title</th><th className="p-3">Starts</th><th className="p-3">Check</th></tr></thead>
                <tbody>
                  <AnimatePresence>
                    {rows?.map((r, i) => (
                      <motion.tr key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className={clsx("border-t border-line", r.problems.length && "bg-red-50/60")}>
                        <td className="p-3">{r.problems.length ? <TriangleAlert size={16} className="text-danger" /> : <CheckCircle2 size={16} className="text-pine-700" />}</td>
                        <td className="p-3 font-medium">{r.name}</td><td className="p-3">{r.email}</td><td className="p-3">{r.title}</td><td className="p-3 whitespace-nowrap">{r.startDate}</td>
                        <td className="p-3 text-xs">{r.problems.length ? <span className="text-danger">Fix: {r.problems.join(", ")}</span> : "Ready"}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <button disabled={!ok || pending} onClick={commit} className="min-h-11 rounded-xl bg-saffron-400 font-semibold text-pine-950 disabled:opacity-50">{pending ? "Adding…" : `Add ${ok} ${ok === 1 ? "person" : "people"}`}</button>
          </div>
        )}
      </Modal>
    </>
  );
}
