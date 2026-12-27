import Link from "next/link";
import { ArrowRight, Clock, MapPin, Megaphone, UsersRound } from "lucide-react";
import { GiveShoutout } from "@/components/culture/GiveShoutout";
import { KIND } from "@/components/culture/kinds";
import { ShoutoutCard } from "@/components/culture/ShoutoutCard";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Card } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { getAnnouncements, getCalendar, getInterviews, getShoutouts, getSurveys, hasAnswered, VALUES } from "@/lib/culture";
import { fmtDay, fmtWhen } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "Culture" };

export default async function EssCulture() {
  const v = await getViewer();
  const now = await getNow();
  const today = now.slice(0, 10);
  const [cal, ann, shouts, surveys, emps, ivs] = await Promise.all([getCalendar(now.slice(0, 7)), getAnnouncements(), getShoutouts(30), getSurveys(), db.select().from(schema.employees).all(), getInterviews()]);
  const upcoming = cal.filter((c) => c.date >= today && c.kind !== "interview").slice(0, 6);
  const mine = ann.filter((a) => a.sentAt && (a.audienceLabel === "Everyone" || JSON.parse(a.audience).includes(v.departmentId))).slice(0, 3);
  const open = surveys.find((s) => s.status === "open");
  const todo = open && !(await hasAnswered(open.id, v.id)) ? open : null;
  const myIvs = ivs.filter((i) => i.status === "scheduled" && (JSON.parse(i.panel) as string[]).includes(v.id));

  return (
    <div className="flex flex-col gap-7">
      <div>
        <p className="text-sm text-muted">Life at Northwind</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Culture & events</h1>
      </div>
      {todo && (
        <Reveal>
          <Link href={`/ess/pulse/${todo.id}`} className="grain relative flex items-center gap-4 overflow-hidden rounded-3xl bg-saffron-400 p-5 text-pine-950 transition hover:-translate-y-0.5 sm:p-6">
            <span className="text-4xl">📊</span>
            <span className="min-w-0 flex-1"><span className="block font-display text-xl font-semibold">{todo.title} is open</span><span className="block text-sm">5 quick questions, 1 minute, fully anonymous. Closes {fmtDay(todo.closeAt)}.</span></span>
            <ArrowRight className="shrink-0" />
          </Link>
        </Reveal>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          {mine.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Megaphone size={18} />Announcements</h2>
              <div className="mt-3 flex flex-col gap-3">
                {mine.map((a) => (
                  <Card key={a.id} className="p-5"><p className="font-semibold">{a.title}</p><p className="mt-1 text-[15px] text-muted">{a.body}</p><p className="mt-2 text-xs text-muted">{fmtWhen(a.sentAt!, now)} · {a.audienceLabel}</p></Card>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="font-display text-xl font-semibold">Shout-outs</h2>
            <div className="mt-3 columns-1 gap-4 sm:columns-2">{shouts.map((s) => <ShoutoutCard key={s.id} s={s} when={fmtWhen(s.at, now)} />)}</div>
          </section>
        </div>
        <div className="flex flex-col gap-6">
          <GiveShoutout people={emps.filter((e) => e.id !== v.id).map((e) => ({ id: e.id, name: e.name, title: e.title }))} values={VALUES} />
          <section>
            <h2 className="font-display text-xl font-semibold">Coming up</h2>
            <Stagger className="mt-3 flex flex-col gap-2">
              {upcoming.map((x, i) => (
                <StaggerItem key={i}>
                  <Card className="flex items-center gap-3 p-3.5">
                    <span className={`h-10 w-1.5 shrink-0 rounded-full ${KIND[x.kind]?.dot}`} />
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{x.title}</p><p className="flex flex-wrap gap-x-3 text-sm text-muted"><span>{x.date === today ? "Today" : fmtDay(x.date + "T09:00")}</span>{x.time && <span className="inline-flex items-center gap-1"><Clock size={12} />{x.time}</span>}{x.place && <span className="inline-flex items-center gap-1"><MapPin size={12} />{x.place}</span>}</p></div>
                  </Card>
                </StaggerItem>
              ))}
            </Stagger>
          </section>
          {myIvs.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><UsersRound size={18} />Interviews you're on</h2>
              <Card className="mt-3 divide-y divide-line">{myIvs.map((i) => <div key={i.id} className="p-4"><p className="font-semibold">{i.candidate} · {i.role}</p><p className="text-sm text-muted">{fmtDay(i.date + "T09:00")}, {i.time} · {i.location}</p></div>)}</Card>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
