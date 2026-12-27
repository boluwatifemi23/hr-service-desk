import { Bell, CheckCircle2, CornerDownRight, Send, Siren, XCircle } from "lucide-react";
import { Card, StatusBadge } from "@/components/ui";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { DecisionButtons } from "@/components/DecisionButtons";
import { MessagePreview } from "@/components/notify/MessagePreview";
import { CalendarX2, Download, Mail, MessagesSquare } from "lucide-react";
import type { getRequest } from "@/lib/data";
import { fmtDay, fmtWhen, waitingLabel } from "@/lib/time";

const EV = {
  submitted: { icon: Send, cls: "bg-ink text-white" },
  routed: { icon: CornerDownRight, cls: "bg-pine-100 text-pine-700" },
  reminded: { icon: Bell, cls: "bg-saffron-100 text-saffron-700" },
  escalated: { icon: Siren, cls: "bg-red-50 text-danger" },
  approved: { icon: CheckCircle2, cls: "bg-pine-700 text-white" },
  rejected: { icon: XCircle, cls: "bg-stone-200 text-muted" },
  note: { icon: Send, cls: "bg-stone-100 text-muted" },
} as const;

const STEP_LABEL: Record<string, string> = { manager: "Manager", hr: "HR", payroll: "Payroll" };

export function RequestDetail({ data, canAct = false, canDownload = false }: { data: NonNullable<Awaited<ReturnType<typeof getRequest>>>; canAct?: boolean; canDownload?: boolean }) {
  const { item, events, steps, now, requester, messages } = data;
  const details = Object.entries(JSON.parse(item.details || "{}") as Record<string, string>).filter(([k]) => !k.startsWith("_"));
  const closed = item.stage === "done" || item.stage === "rejected";
  const stageIdx = steps.indexOf(item.stage);
  const isLetter = item.type.toLowerCase().includes("letter");

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted">{item.id}</p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">{item.title}</h2>
            <p className="mt-1 text-sm text-muted">{item.requester} · {item.dept} · requested {fmtWhen(item.createdAt, now)}</p>
          </div>
          {!closed && canAct && <DecisionButtons id={item.id} label={isLetter && stageIdx === steps.length - 1 ? "Approve and send letter" : "Approve"} />}
        </div>

        <ol className="mt-5 flex flex-wrap items-center gap-2" aria-label="Progress">
          <li className="rounded-full bg-pine-50 px-3 py-1.5 text-sm font-semibold text-pine-700">Submitted</li>
          {steps.map((s, i) => {
            const done = closed ? item.stage === "done" : i < stageIdx;
            const current = !closed && i === stageIdx;
            return (
              <li key={s} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${current ? "bg-pine-800 text-white" : done ? "bg-pine-50 text-pine-700" : "bg-stone-100 text-muted"}`}>
                {STEP_LABEL[s]}{current ? `: waiting ${waitingLabel(item.waited)}` : ""}
              </li>
            );
          })}
          <li className={`rounded-full px-3 py-1.5 text-sm font-semibold ${item.stage === "done" ? "bg-saffron-400 text-pine-950" : "bg-stone-100 text-muted"}`}>{isLetter ? "Letter sent" : "Closed"}</li>
          <li className="ml-auto"><StatusBadge stage={item.stage} escalated={item.escalated} reminded={!!item.remindedAt} /></li>
        </ol>

        {item.stage === "rejected" && events.find((e) => e.kind === "rejected") && (
          <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-danger ring-1 ring-red-100"><strong className="font-semibold">Reason: </strong>{events.find((e) => e.kind === "rejected")!.message.replace(/^Rejected:?\s*/, "") || "No reason given"}</p>
        )}
        {data.overlaps.length > 0 && (
          <div className="mt-5 flex gap-3 rounded-xl bg-saffron-50 p-4 text-sm ring-1 ring-saffron-200">
            <CalendarX2 size={20} className="shrink-0 text-saffron-700" />
            <div>
              <p className="font-semibold text-saffron-700">Overlaps with {data.overlaps.length} colleague{data.overlaps.length === 1 ? "" : "s"} on the same team</p>
              <ul className="mt-1 text-ink">{data.overlaps.map((o) => <li key={o.requestId}>{o.name}: {o.from === o.to ? o.from.slice(5) : `${o.from.slice(8)}–${o.to.slice(8)} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(o.to.slice(5, 7)) - 1]}`} ({o.status})</li>)}</ul>
            </div>
          </div>
        )}
        {details.length > 0 && (
          <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-paper p-4 sm:grid-cols-2 xl:grid-cols-4">
            {details.map(([k, v]) => (
              <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>
            ))}
          </dl>
        )}
      </Card>

      <div className={`grid gap-5 ${isLetter ? "xl:grid-cols-2" : ""}`}>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold">Timeline</h3>
          <Stagger as="ul" className="relative mt-4 flex flex-col gap-5 before:absolute before:bottom-2 before:left-[17px] before:top-2 before:w-px before:bg-line">
            {events.map((e) => {
              const I = EV[e.kind];
              return (
                <StaggerItem as="li" key={e.id} className="relative flex gap-3">
                  <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full ring-4 ring-white ${I.cls}`}><I.icon size={16} /></span>
                  <div className="text-sm">
                    <p><span className="font-semibold">{e.actor}</span> {e.message.charAt(0).toLowerCase() + e.message.slice(1)}</p>
                    <p className="text-xs text-muted">{fmtWhen(e.at, now)}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </Card>
        {isLetter && (
          <Reveal>
            <Card className="h-full p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold">Letter preview</h3>
                {canDownload ? (
                  <a href={`/api/letters/${item.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-pine-800 px-3 text-sm font-semibold text-white hover:bg-pine-700"><Download size={15} />{item.stage === "done" ? "Download PDF" : "Preview draft PDF"}</a>
                ) : <span className="text-xs text-muted">Template: {item.type} v3</span>}
              </div>
              <div className="mt-4 rounded-xl border border-line p-5 font-serif text-[15px] leading-relaxed">
                <p className="font-sans font-semibold text-pine-700">Northwind Group</p>
                <p className="mt-3">{fmtDay(now)} 2027</p>
                <p className="mt-3">{details.find(([k]) => k === "Addressed to" || k === "Embassy")?.[1] ?? "To whom it may concern"}</p>
                <p className="mt-3">We confirm that {item.requester} has been employed by Northwind Group as a {requester?.title ?? "staff member"} since {fmtDay((requester?.startDate ?? "2025-01-01") + "T09:00").slice(4)} {requester?.startDate.slice(0, 4)}, on a permanent contract.</p>
                <p className="mt-3">Yours faithfully,<br />{data.signatory.name}, {data.signatory.title}</p>
              </div>
            </Card>
          </Reveal>
        )}
      </div>
      {messages.length > 0 && (
        <Card className="p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold">Emails and Teams messages sent <span className="font-sans text-sm font-normal text-muted">· {messages.length}</span></h3>
          <div className="mt-3 flex flex-col gap-2">
            {messages.map((m) => (
              <details key={m.id} className="group rounded-xl border border-line open:bg-paper">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-3 py-2 text-sm">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${m.channel === "email" ? "bg-pine-50 text-pine-700" : "bg-saffron-100 text-saffron-700"}`}>{m.channel === "email" ? <Mail size={15} /> : <MessagesSquare size={15} />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.subject}</span><span className="block truncate text-xs text-muted">To {m.toLabel.replace(/ <.*>/, "")} · {fmtWhen(m.at, now)}</span></span>
                  <span className="text-xs font-semibold text-pine-700 group-open:hidden">Preview</span>
                </summary>
                <div className="p-3 pt-0"><MessagePreview m={m} now={now} /></div>
              </details>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
