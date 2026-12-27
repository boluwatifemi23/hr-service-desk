import { CalendarDays, UserRound } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion";
import { TaskCheck } from "@/components/TaskCheck";
import { Avatar, Badge, Card, PageTitle } from "@/components/ui";
import { getOnboarding } from "@/lib/data";
import { fmtDay } from "@/lib/time";

export const metadata = { title: "Onboarding" };

export default async function Onboarding() {
  const { now, hires } = await getOnboarding();
  const today = now.slice(0, 10);
  const overdue = hires.reduce((s, h) => s + h.overdue, 0);
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow={`${hires.length} new hires · ${overdue} overdue task${overdue === 1 ? "" : "s"} · owners are chased automatically`} title="Onboarding" />
      <Stagger className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
        {hires.map((h) => {
          const started = h.startDate <= today;
          return (
            <StaggerItem key={h.id}>
              <Card className="flex h-full flex-col overflow-hidden">
                <div className="flex items-center gap-4 bg-pine-900 p-5 text-white">
                  <div className="relative">
                    <svg viewBox="0 0 48 48" className="h-16 w-16 -rotate-90" aria-hidden>
                      <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
                      <circle cx="24" cy="24" r="20" fill="none" stroke="#f7ae2a" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(h.pct / 100) * 125.6} 125.6`} />
                    </svg>
                    <span className="absolute inset-0 grid place-items-center font-display text-sm font-bold">{h.pct}%</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold">{h.name}</p>
                    <p className="truncate text-sm text-pine-200">{h.title}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line px-5 py-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><CalendarDays size={13} />{started ? "Started" : "Starts"} {fmtDay(h.startDate + "T09:00")}</span>
                  <span className="inline-flex items-center gap-1"><UserRound size={13} />Manager: {h.manager}</span>
                  {h.overdue > 0 && <Badge tone="danger">{h.overdue} overdue</Badge>}
                </div>
                <div className="flex flex-1 flex-col gap-0.5 p-3">
                  {h.tasks.map((t) => <TaskCheck key={t.id} id={t.id} title={t.title} owner={t.owner} due={t.dueDate} done={!!t.doneAt} overdue={t.dueDate < today} canEdit />)}
                </div>
                <div className="flex items-center gap-2 border-t border-line px-5 py-3 text-sm text-muted"><Avatar name={h.name} size={24} />{h.done} of {h.total} done</div>
              </Card>
            </StaggerItem>
          );
        })}
      </Stagger>
    </div>
  );
}
