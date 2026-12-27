import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, PartyPopper } from "lucide-react";
import { DecisionButtons } from "@/components/DecisionButtons";
import { Reveal } from "@/components/motion";
import { Avatar, Card, StatusBadge } from "@/components/ui";
import { getTeam } from "@/lib/data";
import { fmtDay, waitingLabel } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "Team" };

export default async function Team() {
  const viewer = await getViewer();
  if (viewer.role !== "manager") redirect("/ess");
  const { team, pending, recent } = await getTeam(viewer);

  return (
    <div className="flex flex-col gap-7">
      <div>
        <p className="text-sm text-muted">Your team · {team.length} people</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{pending.length ? `${pending.length} waiting on you` : "You're all caught up"}</h1>
        <div className="mt-4 flex -space-x-2">
          {team.map((t) => <span key={t.id} title={t.name} className="rounded-full ring-2 ring-paper"><Avatar name={t.name} size={36} /></span>)}
        </div>
      </div>

      <section className="flex flex-col gap-3">
        {pending.map((r, i) => {
          const d = JSON.parse(r.details || "{}") as Record<string, string>;
          return (
            <Reveal key={r.id} delay={i * 0.06}>
              <Card className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={r.requester} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{r.requester}</p>
                      <StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} />
                    </div>
                    <Link href={`/ess/requests/${r.id}`} className="font-display text-xl font-semibold hover:underline">{r.title}</Link>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      {d.Dates && <span className="inline-flex items-center gap-1"><CalendarDays size={14} />{d.Dates}</span>}
                      {d.Cover && <span>Cover: {d.Cover}</span>}
                      <span>Waiting {waitingLabel(r.waited)}</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4 border-t border-line pt-4"><DecisionButtons id={r.id} label="Approve" /></div>
              </Card>
            </Reveal>
          );
        })}
        {!pending.length && (
          <Card className="grid place-items-center gap-2 p-10 text-center">
            <PartyPopper className="text-saffron-500" size={32} />
            <p className="font-semibold">No approvals waiting</p>
            <p className="text-sm text-muted">When someone on your team asks for leave, it lands here and you get a Teams message.</p>
          </Card>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold">Recent team requests</h2>
        <Card className="mt-3 divide-y divide-line overflow-hidden">
          {recent.map((r) => (
            <Link key={r.id} href={`/ess/requests/${r.id}`} className="flex items-center gap-3 p-4 transition hover:bg-paper">
              <Avatar name={r.requester} size={34} />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{r.title}</p><p className="truncate text-sm text-muted">{r.requester} · {fmtDay(r.createdAt)}</p></div>
              <StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} />
            </Link>
          ))}
        </Card>
      </section>
    </div>
  );
}
