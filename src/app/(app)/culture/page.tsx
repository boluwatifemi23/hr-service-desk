import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { AddEvent } from "@/components/culture/AddEvent";
import { KIND } from "@/components/culture/kinds";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Card } from "@/components/ui";
import { getNow } from "@/lib/automation";
import { getCalendar } from "@/lib/culture";
import { HOLIDAYS, fmtDay } from "@/lib/time";

export const metadata = { title: "People & Culture" };
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const shift = (m: string, by: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + by, 1)).toISOString().slice(0, 7);

export default async function CultureCalendar({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const now = await getNow();
  const today = now.slice(0, 10);
  const { m = now.slice(0, 7) } = await searchParams;
  const items = await getCalendar(m);
  const [y, mo] = m.split("-").map(Number);
  const first = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((first + n) / 7) * 7 }, (_, i) => (i - first >= 0 && i - first < n ? `${m}-${String(i - first + 1).padStart(2, "0")}` : null));
  const upcoming = items.filter((i) => i.date >= today).slice(0, 8);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href={`?m=${shift(m, -1)}`} aria-label="Previous month" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white"><ChevronLeft size={18} /></Link>
            <h2 className="min-w-44 text-center font-display text-2xl font-semibold">{MON[mo - 1]} {y}</h2>
            <Link href={`?m=${shift(m, 1)}`} aria-label="Next month" className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white"><ChevronRight size={18} /></Link>
          </div>
          <AddEvent today={today} />
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted">
          {["fun", "wellness", "learning", "townhall", "birthday", "anniversary", "joiner", "interview"].map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${KIND[k].dot}`} />{KIND[k].label}</span>)}
        </div>
        <Reveal>
          <Card className="hidden overflow-hidden md:block">
            <div className="grid grid-cols-7 border-b border-line bg-paper text-center text-xs font-semibold text-muted">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-2.5">{d}</div>)}</div>
            <div className="grid grid-cols-7">
              {cells.map((d, i) => {
                const list = d ? items.filter((x) => x.date === d) : [];
                const weekend = i % 7 >= 5;
                return (
                  <div key={i} className={`min-h-32 border-b border-r border-line p-1.5 ${!d ? "bg-paper/60" : weekend ? "bg-paper/40" : ""} ${d === today ? "bg-saffron-50" : ""}`}>
                    {d && (
                      <>
                        <div className="flex items-center justify-between px-1">
                          <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-semibold ${d === today ? "bg-saffron-400 text-pine-950" : "text-muted"}`}>{Number(d.slice(8))}</span>
                          {HOLIDAYS.includes(d) && <span className="text-[10px] font-semibold text-danger">Holiday</span>}
                        </div>
                        <div className="mt-1 flex flex-col gap-1">
                          {list.slice(0, 3).map((x, j) => <span key={j} title={`${x.title}${x.time ? ` · ${x.time}` : ""}`} className={`truncate rounded-md px-1.5 py-1 text-[11px] font-medium ${KIND[x.kind]?.chip}`}>{x.time && <span className="font-normal">{x.time} </span>}{x.title}</span>)}
                          {list.length > 3 && <span className="px-1.5 text-[11px] font-semibold text-muted">+{list.length - 3} more</span>}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </Reveal>
        <Card className="divide-y divide-line md:hidden">
          {items.map((x, i) => (
            <div key={i} className="flex items-center gap-3 p-3.5">
              <span className={`h-9 w-1.5 shrink-0 rounded-full ${KIND[x.kind]?.dot}`} />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{x.title}</p><p className="text-sm text-muted">{fmtDay(x.date + "T09:00")}{x.time ? ` · ${x.time}` : ""}</p></div>
            </div>
          ))}
        </Card>
      </div>
      <div className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-semibold">Coming up</h2>
        <Stagger className="flex flex-col gap-3">
          {upcoming.map((x, i) => (
            <StaggerItem key={i}>
              <Card className="flex gap-3 p-4">
                <div className="grid w-12 shrink-0 place-items-center rounded-xl bg-pine-800 py-1.5 text-white">
                  <span className="text-[10px] uppercase text-pine-200">{MON[Number(x.date.slice(5, 7)) - 1].slice(0, 3)}</span>
                  <span className="font-display text-xl font-semibold leading-none">{Number(x.date.slice(8))}</span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">{x.title}</p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted">{x.time && <span className="inline-flex items-center gap-1"><Clock size={13} />{x.time}</span>}{x.place && <span className="inline-flex items-center gap-1"><MapPin size={13} />{x.place}</span>}</p>
                  <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${KIND[x.kind]?.chip}`}>{KIND[x.kind]?.label}</span>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </div>
  );
}
