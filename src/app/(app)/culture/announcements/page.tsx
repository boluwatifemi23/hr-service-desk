import Link from "next/link";
import { Bell, CalendarClock, Mail, MessagesSquare } from "lucide-react";
import { Composer } from "@/components/culture/Composer";
import { Stagger, StaggerItem } from "@/components/motion";
import { Badge, Card } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { getAnnouncements } from "@/lib/culture";
import { fmtWhen } from "@/lib/time";

export const metadata = { title: "Announcements" };
const ICON = { email: Mail, teams: MessagesSquare, app: Bell } as const;

export default async function Announcements() {
  const [now, list, emps, depts] = await Promise.all([getNow(), getAnnouncements(), db.select().from(schema.employees).all(), db.select().from(schema.departments).all()]);
  const d = depts.map((x) => ({ id: x.id, name: x.name, count: emps.filter((e) => e.departmentId === x.id).length }));
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
      <Composer depts={d} total={emps.length} now={now} />
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-semibold">Sent and scheduled</h2>
        <Stagger className="flex flex-col gap-3">
          {list.map((a) => (
            <StaggerItem key={a.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-semibold">{a.title}</p>
                  {a.sentAt ? <Badge tone="pine">Sent to {a.reach}</Badge> : <Badge tone="saffron"><CalendarClock size={12} />Scheduled</Badge>}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{a.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span>{a.audienceLabel}</span>
                  <span className="flex gap-1.5">{a.channelList.map((c) => { const I = ICON[c as keyof typeof ICON]; return I ? <I key={c} size={14} /> : null; })}</span>
                  <span>{a.sentAt ? fmtWhen(a.sentAt, now) : `Goes out ${fmtWhen(a.sendAt, now)}`}</span>
                  {a.sentAt && <Link href={`/messages?q=${encodeURIComponent(a.title)}`} className="font-semibold text-pine-700 hover:underline">See the email</Link>}
                </div>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </div>
  );
}
