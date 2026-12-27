import Link from "next/link";
import { Search } from "lucide-react";
import { RoleSelect } from "@/components/admin/Controls";
import { ImportExcel, InviteUser } from "@/components/admin/PeopleTools";
import { ExportCsv } from "@/components/notify/ExportCsv";
import { Avatar, Badge, Card } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { PERSONAS } from "@/lib/personas";
import { getSetting } from "@/lib/settings";

export const metadata = { title: "Settings · Users and roles" };
const ROLE = { head_hr: "Head of HR", hr_admin: "HR admin", manager: "Manager", staff: "Staff" } as const;

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; r?: string }> }) {
  const { q = "", r = "all" } = await searchParams;
  const [people, depts, now, m] = await Promise.all([db.select().from(schema.employees).all(), db.select().from(schema.departments).all(), getNow(), getSetting("m365")]);
  const dname = new Map(depts.map((d) => [d.id, d.name]));
  const byId = new Map(people.map((p) => [p.id, p]));
  const locked = new Set(PERSONAS.map((p) => p.id));
  const shown = people.filter((p) => (r === "all" || p.role === r) && (!q || `${p.name} ${p.email} ${p.title}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.name.localeCompare(b.name));
  const counts = Object.fromEntries(Object.keys(ROLE).map((k) => [k, people.filter((p) => p.role === k).length]));

  return (
    <Card className="p-5 md:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold">Users and roles</h2>
          <p className="text-sm text-muted">{people.length} people. Roles decide what each person can see and approve.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {m.excel && <ImportExcel depts={depts.map((d) => ({ value: d.id, label: d.name }))} people={people.map((p) => ({ id: p.id, email: p.email }))} />}
          {m.excel && <ExportCsv label="Export staff" name={`staff-${now.slice(0, 10)}.xlsx`} rows={[["Full name", "Work email", "Job title", "Department", "Manager", "Role", "Start date", "Birthday"], ...people.map((p) => [p.name, p.email, p.title, dname.get(p.departmentId) ?? "", byId.get(p.managerId ?? "")?.name ?? "", ROLE[p.role], p.startDate, p.birthday])]} />}
          <InviteUser today={now.slice(0, 10)} depts={depts.map((d) => ({ value: d.id, label: d.name }))} managers={people.filter((p) => p.role !== "staff").map((p) => ({ value: p.id, label: p.name }))} />
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="flex gap-2 overflow-x-auto" aria-label="Filter by role">
          {[["all", `Everyone · ${people.length}`], ...Object.entries(ROLE).map(([k, l]) => [k, `${l} · ${counts[k]}`])].map(([k, l]) => (
            <Link key={k} href={`?r=${k}${q ? `&q=${q}` : ""}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${r === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{l}</Link>
          ))}
        </nav>
        <form className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 md:w-72"><input type="hidden" name="r" value={r} /><Search size={16} className="text-muted" /><input name="q" defaultValue={q} placeholder="Search people" aria-label="Search people" className="min-h-11 w-full bg-transparent text-sm outline-none" /></form>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {shown.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={p.name} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.name} {p.startDate > now.slice(0, 10) && <Badge tone="saffron">Starts {p.startDate}</Badge>}</p>
                <p className="truncate text-sm text-muted">{p.title} · {dname.get(p.departmentId)} · {p.email}</p>
              </div>
            </div>
            <div className="pl-12 sm:pl-0"><RoleSelect id={p.id} role={p.role} locked={locked.has(p.id) || p.role === "head_hr"} /></div>
          </li>
        ))}
        {!shown.length && <li className="py-10 text-center text-muted">Nobody matches that search.</li>}
      </ul>
    </Card>
  );
}
