import { CalendarDays, FileSpreadsheet, FolderOpen, Mail, MessagesSquare } from "lucide-react";
import { AppSwitch } from "@/components/admin/Controls";
import { Card } from "@/components/ui";
import { getSetting } from "@/lib/settings";

export const metadata = { title: "Settings · Microsoft 365" };

const APPS = [
  { key: "outlook", name: "Outlook", icon: Mail, does: "Sends emails for new requests, reminders, escalations, decisions, welcomes and document chasers.", off: "People only see the bell in the app." },
  { key: "teams", name: "Teams", icon: MessagesSquare, does: "Posts approval cards to managers, the IT helpdesk channel, birthdays, events and shout-outs.", off: "No Teams messages are posted." },
  { key: "excel", name: "Excel", icon: FileSpreadsheet, does: "Lets HR import staff from a spreadsheet and export any list to .xlsx.", off: "Staff import and export are hidden." },
  { key: "sharepoint", name: "SharePoint", icon: FolderOpen, does: "Will file approved letters and verified documents in each person's HR folder (switched on at launch).", off: "Files stay in HR Service Desk only." },
] as const;

export default async function M365() {
  const m = await getSetting("m365");
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        {APPS.map((a) => (
          <Card key={a.key} className="flex gap-4 p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-pine-800 text-saffron-300"><a.icon size={22} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3"><p className="font-display text-lg font-semibold">{a.name}</p><AppSwitch app={a.key} on={m[a.key]} /></div>
              <p className="mt-1 text-sm">{a.does}</p>
              <p className="mt-2 text-xs text-muted">When off: {a.off}</p>
            </div>
          </Card>
        ))}
      </div>
      <p className="flex items-center gap-2 text-sm text-muted"><CalendarDays size={15} />In this demo, emails and Teams posts are shown on the Emails &amp; Teams page instead of being sent.</p>
    </div>
  );
}
