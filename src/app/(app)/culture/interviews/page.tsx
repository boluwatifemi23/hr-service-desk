import { Clock, MapPin, Video } from "lucide-react";
import { InterviewActions } from "@/components/culture/InterviewActions";
import { ScheduleInterview } from "@/components/culture/ScheduleInterview";
import { Stagger, StaggerItem } from "@/components/motion";
import { Avatar, Badge, Card } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { getInterviews } from "@/lib/culture";
import { fmtDay } from "@/lib/time";

export const metadata = { title: "Interviews" };

export default async function Interviews() {
  const [now, list, emps] = await Promise.all([getNow(), getInterviews(), db.select().from(schema.employees).all()]);
  const upcoming = list.filter((i) => i.status === "scheduled");
  const past = list.filter((i) => i.status !== "scheduled");
  const days = [...new Set(upcoming.map((i) => i.date))];
  return (
    <div className="grid gap-6 xl:grid-cols-[440px_1fr]">
      <ScheduleInterview people={emps.map((e) => ({ id: e.id, name: e.name, title: e.title }))} today={now.slice(0, 10)} />
      <div className="flex flex-col gap-5">
        {days.map((d) => (
          <section key={d}>
            <h2 className="mb-2 text-sm font-semibold text-muted">{d === now.slice(0, 10) ? "Today" : fmtDay(d + "T09:00")}</h2>
            <Stagger className="flex flex-col gap-3">
              {upcoming.filter((i) => i.date === d).map((i) => (
                <StaggerItem key={i.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={i.candidate} size={44} />
                        <div><p className="font-semibold">{i.candidate}</p><p className="text-sm text-muted">{i.role}</p></div>
                      </div>
                      {i.remindedAt ? <Badge tone="pine">Reminders sent</Badge> : <Badge>Invites sent</Badge>}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      <span className="inline-flex items-center gap-1"><Clock size={14} />{i.time} · {i.minutes} min</span>
                      <span className="inline-flex items-center gap-1">{i.location === "Teams meeting" ? <Video size={14} /> : <MapPin size={14} />}{i.location}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <div className="flex items-center gap-2 text-sm"><span className="text-muted">Panel</span><span className="flex -space-x-2">{i.panelNames.map((n) => <span key={n} title={n} className="rounded-full ring-2 ring-white"><Avatar name={n} size={28} /></span>)}</span></div>
                      <InterviewActions id={i.id} />
                    </div>
                  </Card>
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        ))}
        {!upcoming.length && <Card className="p-10 text-center text-muted">No interviews coming up.</Card>}
        {past.length > 0 && <p className="text-sm text-muted">{past.length} past or cancelled interview{past.length === 1 ? "" : "s"}.</p>}
      </div>
    </div>
  );
}
