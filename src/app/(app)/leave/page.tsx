import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CalendarLegend, LeaveCalendar } from "@/components/LeaveCalendar";
import { ExportCsv } from "@/components/notify/ExportCsv";
import { Reveal } from "@/components/motion";
import { Card, CardHead, PageTitle } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { getBalances, getLeaveSpans, getPolicy } from "@/lib/leave";

export const metadata = { title: "Leave calendar" };

const shift = (m: string, by: number) => { const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + by, 1)); return d.toISOString().slice(0, 7); };

export default async function LeavePage({ searchParams }: { searchParams: Promise<{ m?: string; dept?: string }> }) {
  const now = await getNow();
  const { m = now.slice(0, 7), dept } = await searchParams;
  const [emps, depts, spans] = await Promise.all([db.select().from(schema.employees).all(), db.select().from(schema.departments).all(), getLeaveSpans()]);
  const dname = new Map(depts.map((d) => [d.id, d.name]));
  const people = emps.filter((e) => !dept || e.departmentId === dept).map((e) => ({ id: e.id, name: e.name, group: dname.get(e.departmentId) ?? "" })).sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
  const policy = await getPolicy();
  const balances = await Promise.all(emps.map(async (e) => ({ e, b: await getBalances(e.id) })));
  const q = (x: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ m, dept, ...x }).filter(([, v]) => v) as [string, string][]).toString();
  const pending = spans.filter((s) => s.status === "pending" && s.to >= now.slice(0, 10)).length;
  const offToday = spans.filter((s) => s.status === "approved" && s.from <= now.slice(0, 10) && s.to >= now.slice(0, 10)).length;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow={`${offToday} off today · ${pending} waiting for approval`} title="Leave calendar">
        <div className="flex items-center gap-2">
          <Link href={q({ m: shift(m, -1) })} aria-label="Previous month" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white"><ChevronLeft size={18} /></Link>
          <Link href={q({ m: now.slice(0, 7) })} className="min-h-11 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold">This month</Link>
          <Link href={q({ m: shift(m, 1) })} aria-label="Next month" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white"><ChevronRight size={18} /></Link>
        </div>
      </PageTitle>
      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Department">
        <Link href={q({ dept: undefined })} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${!dept ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>Everyone</Link>
        {depts.map((d) => <Link key={d.id} href={q({ dept: d.id })} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${dept === d.id ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{d.name}</Link>)}
      </nav>
      <CalendarLegend />
      <Reveal><LeaveCalendar month={m} people={people} spans={spans} today={now.slice(0, 10)} hrefFor={(id) => `/requests/${id}`} /></Reveal>

      <Card>
        <CardHead title="Leave balances, 2027" sub={`Annual ${policy["Annual leave"]} days, sick ${policy["Sick leave"]} days · change in Settings`}
          action={<ExportCsv name={`leave-balances-${now.slice(0, 10)}.xlsx`} rows={[["Name", "Department", "Annual taken", "Annual pending", "Annual left", "Sick taken", "Sick left"], ...balances.map(({ e, b }) => [e.name, dname.get(e.departmentId) ?? "", String(b[0].taken), String(b[0].booked), String(b[0].left), String(b[1].taken), String(b[1].left)])]} />} />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-paper text-muted"><tr>{["Name", "Department", "Annual leave", "Sick leave"].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {balances.sort((a, b) => a.b[0].left - b.b[0].left).map(({ e, b }) => (
                <tr key={e.id}>
                  <td className="px-5 py-3 font-semibold">{e.name}</td>
                  <td className="px-5 py-3 text-muted">{dname.get(e.departmentId)}</td>
                  {b.map((x) => (
                    <td key={x.type} className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-2 w-32 overflow-hidden rounded-full bg-stone-100">
                          <div className="bg-pine-700" style={{ width: `${(x.taken / x.entitled) * 100}%` }} />
                          <div className="bg-saffron-400" style={{ width: `${(x.booked / x.entitled) * 100}%` }} />
                        </div>
                        <span className="tabular"><strong>{x.left}</strong> left</span>
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
