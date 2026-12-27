import Link from "next/link";
import { ArrowLeft, Mail, MessagesSquare, Search } from "lucide-react";
import { MessagePreview } from "@/components/notify/MessagePreview";
import { Card, PageTitle } from "@/components/ui";
import { getNow } from "@/lib/automation";
import { getOutbox } from "@/lib/data";
import { fmtWhen } from "@/lib/time";

export const metadata = { title: "Emails & Teams" };

export default async function Messages({ searchParams }: { searchParams: Promise<{ c?: string; id?: string; q?: string }> }) {
  const { c = "all", id, q = "" } = await searchParams;
  const [all, now] = await Promise.all([getOutbox({ q }), getNow()]);
  const list = c === "all" ? all : all.filter((m) => m.channel === c);
  const sel = list.find((m) => String(m.id) === id) ?? list[0];
  const href = (x: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ c, q, id, ...x }).filter(([, v]) => v) as [string, string][]).toString();
  const tabs = [["all", "All", all.length], ["email", "Email", all.filter((m) => m.channel === "email").length], ["teams", "Teams", all.filter((m) => m.channel === "teams").length]] as const;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow="Outlook and Teams, through Microsoft 365" title="Emails & Teams messages">
        <p className="max-w-sm text-sm text-muted">Every message the system sends, exactly as people receive it. In the demo nothing leaves the app.</p>
      </PageTitle>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="flex gap-2" aria-label="Channel">
          {tabs.map(([k, l, n]) => (
            <Link key={k} href={href({ c: k, id: undefined })} className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${c === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>
              {k === "email" ? <Mail size={15} /> : k === "teams" ? <MessagesSquare size={15} /> : null}{l} · {n}
            </Link>
          ))}
        </nav>
        <form className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 md:w-80">
          <input type="hidden" name="c" value={c} />
          <Search size={16} className="text-muted" />
          <input name="q" defaultValue={q} placeholder="Search subject, person or ID" aria-label="Search messages" className="min-h-11 w-full bg-transparent text-sm outline-none" />
        </form>
      </div>
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className={`overflow-hidden ${id ? "hidden lg:block" : ""} lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto`}>
          <ul className="divide-y divide-line">
            {list.slice(0, 120).map((m) => (
              <li key={m.id}>
                <Link href={href({ id: String(m.id) })} scroll={false} className={`relative flex gap-3 px-4 py-3.5 transition ${sel?.id === m.id ? "bg-pine-50" : "hover:bg-paper"}`}>
                  {sel?.id === m.id && <span className="absolute inset-y-0 left-0 w-1 bg-pine-700" />}
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${m.channel === "email" ? "bg-pine-50 text-pine-700" : "bg-saffron-100 text-saffron-700"}`}>{m.channel === "email" ? <Mail size={16} /> : <MessagesSquare size={16} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{m.subject}</span>
                    <span className="block truncate text-xs text-muted">To {m.toLabel.replace(/ <.*>/, "")} · {fmtWhen(m.at, now)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!list.length && <p className="p-8 text-center text-sm text-muted">No messages match.</p>}
        </Card>
        <div className={`min-w-0 ${id ? "" : "hidden lg:block"}`}>
          {id && <Link href={href({ id: undefined })} className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-pine-700 lg:hidden"><ArrowLeft size={16} /> All messages</Link>}
          {sel && <MessagePreview key={sel.id} m={sel} now={now} />}
          {sel?.requestId && <Link href={`/requests/${sel.requestId}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-pine-700 hover:underline">Open request {sel.requestId}</Link>}
        </div>
      </div>
    </div>
  );
}
