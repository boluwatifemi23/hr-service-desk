import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { MarkAll } from "./MarkAll";
import { NoteList } from "./NoteList";
import { MessagePreview } from "./MessagePreview";
import type { Message, Note } from "@/lib/data";
import { fmtDay } from "@/lib/time";

export function NotificationsView({ notes, unread, now, tab, base, messages }: { notes: Note[]; unread: number; now: string; tab: string; base: string; messages?: Message[] }) {
  const shown = tab === "unread" ? notes.filter((n) => !n.read) : notes;
  const days = [...new Set(shown.map((n) => n.at.slice(0, 10)))];
  const tabs = [["all", "All"], ["unread", `Unread · ${unread}`], ...(messages ? [["inbox", `Emails & Teams · ${messages.length}`]] : [])];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageTitle eyebrow="Everything that needs you, in one place" title="Notifications">{unread > 0 && <MarkAll />}</PageTitle>
      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Tabs">
        {tabs.map(([k, l]) => (
          <Link key={k} href={`${base}?tab=${k}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${tab === k ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{l}</Link>
        ))}
      </nav>
      {tab === "inbox" && messages ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">These are the emails and Teams messages the system sent you. In the demo they're shown here instead of being delivered.</p>
          {messages.map((m) => <MessagePreview key={m.id} m={m} now={now} />)}
          {!messages.length && <Card className="p-8 text-center text-muted">No messages yet.</Card>}
        </div>
      ) : (
        days.map((d) => (
          <section key={d}>
            <h2 className="mb-2 text-sm font-semibold text-muted">{d === now.slice(0, 10) ? "Today" : fmtDay(d + "T09:00")}</h2>
            <Card className="p-2"><NoteList items={shown.filter((n) => n.at.startsWith(d))} now={now} /></Card>
          </section>
        ))
      )}
      {tab !== "inbox" && !shown.length && <Card className="p-10 text-center text-muted">You're all caught up.</Card>}
    </div>
  );
}
