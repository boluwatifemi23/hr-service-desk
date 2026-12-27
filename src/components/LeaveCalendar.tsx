import Link from "next/link";
import { Fragment } from "react";
import { HOLIDAYS } from "@/lib/time";
import type { Span } from "@/lib/leave";

type Person = { id: string; name: string; group: string };
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["S", "M", "T", "W", "T", "F", "S"];

/** Month grid: one row per person, one column per day. Approved leave is Pine, pending is striped Saffron. */
export function LeaveCalendar({ month, people, spans, today, hrefFor }: { month: string; people: Person[]; spans: Span[]; today: string; hrefFor?: (requestId: string) => string }) {
  const [y, m] = month.split("-").map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days = Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const dow = (d: string) => new Date(d + "T00:00:00Z").getUTCDay();
  const off = (d: string) => dow(d) === 0 || dow(d) === 6 || HOLIDAYS.includes(d);
  const groups = [...new Set(people.map((p) => p.group))];
  // A clash = 2+ people in the same group off on the same working day.
  const clash = new Set<string>();
  for (const g of groups) {
    const ids = people.filter((p) => p.group === g).map((p) => p.id);
    for (const d of days) if (!off(d) && spans.filter((s) => ids.includes(s.employeeId) && s.from <= d && s.to >= d).length >= 2) clash.add(`${g}|${d}`);
  }
  const offCount = (d: string) => (off(d) ? 0 : spans.filter((s) => people.some((p) => p.id === s.employeeId) && s.from <= d && s.to >= d).length);
  const cell = 28;

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="border-separate border-spacing-0 text-xs" style={{ minWidth: 140 + n * cell }}>
        <thead>
          <tr>
            <th className="sticky left-0 z-20 w-[140px] min-w-[140px] border-b border-line bg-white px-3 py-3 text-left font-display text-base font-semibold sm:w-[200px] sm:min-w-[200px] sm:px-4">{MON[m - 1]} {y}</th>
            {days.map((d) => (
              <th key={d} style={{ width: cell, minWidth: cell }} className={`border-b border-line py-2 text-center font-medium ${off(d) ? "bg-paper text-muted/60" : "text-muted"} ${d === today ? "!bg-saffron-100 !text-saffron-700" : ""}`}>
                <span className="block text-[10px]">{DOW[dow(d)]}</span>
                <span className="block text-[12px] font-semibold">{Number(d.slice(8))}</span>
              </th>
            ))}
          </tr>
          <tr>
            <th className="sticky left-0 z-20 border-b border-line bg-white px-4 py-1.5 text-left text-[11px] font-medium text-muted">People off</th>
            {days.map((d) => {
              const c = offCount(d);
              const isClash = groups.some((g) => clash.has(`${g}|${d}`));
              return <th key={d} className={`border-b border-line py-1.5 text-center text-[11px] font-bold ${off(d) ? "bg-paper" : ""} ${isClash ? "text-danger" : "text-pine-700"}`}>{c || ""}</th>;
            })}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Fragment key={g}>
              {groups.length > 1 && (
                <tr key={g + "h"}><td colSpan={n + 1} className="sticky left-0 border-b border-line bg-pine-50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-pine-700">{g}</td></tr>
              )}
              {people.filter((p) => p.group === g).map((p) => {
                const mine = spans.filter((s) => s.employeeId === p.id && s.to >= days[0] && s.from <= days[n - 1]);
                return (
                  <tr key={p.id} className="group">
                    <td className="sticky left-0 z-10 max-w-[140px] truncate border-b border-line bg-white px-3 py-2 text-sm font-medium group-hover:bg-paper sm:max-w-[200px] sm:px-4">{p.name}</td>
                    {days.map((d) => {
                      const s = mine.find((x) => x.from <= d && x.to >= d);
                      const isOff = off(d);
                      const start = s && (s.from === d || d === days[0]);
                      const end = s && (s.to === d || d === days[n - 1]);
                      const bar = s && !isOff;
                      const cls = s?.status === "approved" ? "bg-pine-700" : "bg-[repeating-linear-gradient(135deg,#f7ae2a_0_5px,#fbc44f_5px_10px)]";
                      const inner = bar ? <span className={`absolute inset-y-1.5 ${start ? "left-1 rounded-l-full" : "left-0"} ${end ? "right-1 rounded-r-full" : "right-0"} ${cls}`} title={`${p.name}: ${s!.title} (${s!.status})`} /> : null;
                      return (
                        <td key={d} className={`relative h-10 border-b border-line ${isOff ? "bg-paper" : ""} ${clash.has(`${g}|${d}`) && s ? "bg-red-50" : ""}`}>
                          {bar && hrefFor ? <Link href={hrefFor(s!.requestId)} aria-label={`${p.name}: ${s!.title}`}>{inner}</Link> : inner}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CalendarLegend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
      <span className="inline-flex items-center gap-2"><span className="h-3 w-6 rounded-full bg-pine-700" />Approved</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-6 rounded-full bg-[repeating-linear-gradient(135deg,#f7ae2a_0_5px,#fbc44f_5px_10px)]" />Waiting for approval</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded bg-red-50 ring-1 ring-red-200" /><span className="font-semibold text-danger">2</span> = clash in a team</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded bg-paper ring-1 ring-line" />Weekend or public holiday</span>
    </div>
  );
}
