import { Fragment } from "react";
import { Paperclip } from "lucide-react";
import { fmtWhen } from "@/lib/time";

type M = { channel: "email" | "teams"; toLabel: string; subject: string; body: string; facts: string; cta: string | null; at: string; requestId: string | null };

/** How the email or Teams message looks to the person who receives it. Demo: nothing is really sent. */
export function MessagePreview({ m, now }: { m: M; now: string }) {
  const facts = JSON.parse(m.facts || "[]") as string[][];
  const paras = m.body.split("\n\n");
  if (m.channel === "email") {
    return (
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="border-b border-line bg-paper px-5 py-4">
          <p className="font-display text-lg font-semibold leading-snug">{m.subject}</p>
          <div className="mt-3 flex items-start gap-3 text-sm">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-pine-800 font-display font-bold text-saffron-400">N</span>
            <div className="min-w-0 flex-1">
              <p className="truncate"><span className="font-semibold">Northwind HR</span> <span className="text-muted">&lt;hr@northwind.ng&gt;</span></p>
              <p className="truncate text-muted">To: {m.toLabel}</p>
            </div>
            <span className="shrink-0 text-xs text-muted">{fmtWhen(m.at, now)}</span>
          </div>
        </div>
        <div className="px-5 py-5 text-[15px] leading-relaxed">
          {paras.map((p, i) => <p key={i} className="mb-3 whitespace-pre-line">{p}</p>)}
          {facts.length > 0 && (
            <table className="my-4 w-full overflow-hidden rounded-xl text-sm ring-1 ring-line">
              <tbody>
                {facts.map(([k, v]) => (
                  <tr key={k} className="border-b border-line last:border-0"><td className="w-36 bg-paper px-3 py-2 text-muted">{k}</td><td className="px-3 py-2 font-medium">{k === "Attachment" ? <span className="inline-flex items-center gap-1"><Paperclip size={14} />{v}</span> : v}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {m.cta && <span className="mt-1 inline-block rounded-lg bg-pine-800 px-4 py-2.5 text-sm font-semibold text-white">{m.cta}</span>}
          <p className="mt-6 border-t border-line pt-3 text-xs text-muted">Sent automatically by HR Service Desk. Demo: this email was not really sent.</p>
        </div>
      </div>
    );
  }
  const channel = m.toLabel.startsWith("#");
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-[#f5f4f2] shadow-sm">
      <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-3 text-sm">
        <span className="font-semibold">{channel ? m.toLabel : `Chat with ${m.toLabel}`}</span>
        <span className="text-muted">· Microsoft Teams</span>
      </div>
      <div className="flex gap-3 p-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-saffron-400 font-display font-bold text-pine-950">N</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm"><span className="font-semibold">HR Service Desk</span> <span className="ml-1 rounded bg-stone-200 px-1 text-[10px] font-bold text-muted">APP</span> <span className="ml-1 text-xs text-muted">{fmtWhen(m.at, now)}</span></p>
          <div className="mt-2 overflow-hidden rounded-xl border border-line bg-white">
            <div className="h-1 bg-saffron-400" />
            <div className="p-4">
              <p className="font-semibold">{m.subject}</p>
              <p className="mt-1 text-sm text-muted">{m.body}</p>
              {facts.length > 0 && (
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {facts.map(([k, v]) => <Fragment key={k}><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></Fragment>)}
                </dl>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {m.subject.startsWith("Approval needed") ? (
                  <><span className="rounded-md bg-pine-800 px-3 py-1.5 text-sm font-semibold text-white">Approve</span><span className="rounded-md border border-line px-3 py-1.5 text-sm font-semibold">Reject</span></>
                ) : null}
                {m.cta && <span className="rounded-md border border-line px-3 py-1.5 text-sm font-semibold">{m.cta}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
