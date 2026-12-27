import Link from "next/link";
import { ArrowRight, FileText, Search, Settings, Users } from "lucide-react";
import { Avatar, Card, PageTitle, StatusBadge } from "@/components/ui";
import { db, schema } from "@/db";
import { getRequests } from "@/lib/data";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "Search" };

const PAGES = [
  ["Approval routes", "/admin", "Who approves what, reminders and escalation"], ["Users and roles", "/admin/users", "Invite, import from Excel, change roles"],
  ["Leave allowance", "/admin/policies", "Annual and sick leave days"], ["Letter signatory", "/admin/policies", "Who signs letters"],
  ["Microsoft 365", "/admin/microsoft-365", "Outlook, Teams, Excel, SharePoint"], ["Audit log", "/admin/audit", "Who changed what"],
  ["Leave calendar", "/leave", "Who's off and clashes"], ["Onboarding", "/onboarding", "New hire checklists"], ["Staff documents", "/documents", "Missing and unverified files"],
  ["Pulse survey", "/culture/pulse", "Anonymous team mood"], ["Shout-outs", "/culture/shoutouts", "Recognition"], ["Announcements", "/culture/announcements", "Targeted messages"],
];

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim();
  const v = await getViewer();
  const low = q.toLowerCase();
  const [{ list }, people, depts] = q
    ? await Promise.all([getRequests(v, { stage: "all", q }), db.select().from(schema.employees).all(), db.select().from(schema.departments).all()])
    : [{ list: [] as Awaited<ReturnType<typeof getRequests>>["list"] }, [], []];
  const dname = new Map(depts.map((d) => [d.id, d.name]));
  const staff = people.filter((p) => `${p.name} ${p.title} ${p.email} ${dname.get(p.departmentId)}`.toLowerCase().includes(low)).slice(0, 12);
  const pages = q ? PAGES.filter(([t, , d]) => `${t} ${d}`.toLowerCase().includes(low)) : [];
  const total = list.length + staff.length + pages.length;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageTitle eyebrow={q ? `${total} ${total === 1 ? "result" : "results"} for “${q}”` : "Requests, people and settings"} title="Search" />
      <form role="search" className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 focus-within:border-pine-300">
        <Search size={18} className="shrink-0 text-muted" />
        <input name="q" defaultValue={q} autoFocus placeholder="A name, HR-2027-0105, ‘bank letter’…" aria-label="Search" className="min-h-12 w-full min-w-0 bg-transparent outline-none" />
        <button className="min-h-10 shrink-0 rounded-xl bg-pine-800 px-4 text-sm font-semibold text-white">Search</button>
      </form>
      {q && !total && <Card className="p-10 text-center text-muted">Nothing matches “{q}”. Check the spelling, or search for a request number.</Card>}
      {!!staff.length && (
        <section aria-labelledby="s-people">
          <h2 id="s-people" className="mb-3 flex items-center gap-2 font-display text-lg font-semibold"><Users size={18} />People</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {staff.map((p) => (
              <Link key={p.id} href={`/directory?q=${encodeURIComponent(p.name)}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-pine-300">
                <Avatar name={p.name} />
                <span className="min-w-0"><b className="block truncate">{p.name}</b><span className="block truncate text-sm text-muted">{p.title} · {dname.get(p.departmentId)}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {!!list.length && (
        <section aria-labelledby="s-req">
          <h2 id="s-req" className="mb-3 flex items-center gap-2 font-display text-lg font-semibold"><FileText size={18} />Requests <span className="text-sm font-normal text-muted">{list.length}</span></h2>
          <Card className="divide-y divide-line">
            {list.slice(0, 25).map((r) => (
              <Link key={r.id} href={`/requests/${r.id}`} className="flex items-center gap-3 p-4 hover:bg-paper">
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.title}</span><span className="block truncate text-sm text-muted">{r.id} · {r.requester} · {r.dept}</span></span>
                <StatusBadge stage={r.stage} escalated={r.escalated} />
              </Link>
            ))}
          </Card>
          {list.length > 25 && <Link href={`/requests?stage=all&q=${encodeURIComponent(q)}`} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-pine-700">See all {list.length} <ArrowRight size={15} /></Link>}
        </section>
      )}
      {!!pages.length && (
        <section aria-labelledby="s-pages">
          <h2 id="s-pages" className="mb-3 flex items-center gap-2 font-display text-lg font-semibold"><Settings size={18} />Pages</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {pages.map(([t, h, d]) => <Link key={t} href={h} className="rounded-2xl border border-line bg-white p-3 hover:border-pine-300"><b>{t}</b><span className="block text-sm text-muted">{d}</span></Link>)}
          </div>
        </section>
      )}
    </div>
  );
}
