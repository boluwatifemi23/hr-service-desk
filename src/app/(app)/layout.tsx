import { AppShell } from "@/components/shell/AppShell";
import { getInbox, getNotifications } from "@/lib/data";
import { getViewer } from "@/lib/viewer";
import { isHR } from "@/lib/personas";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!isHR(viewer.role)) redirect("/ess");
  const [{ now, list }, notes] = await Promise.all([getInbox(viewer), getNotifications(viewer.id, 10)]);
  return (
    <AppShell now={now} inboxCount={list.length} viewer={{ id: viewer.id, name: viewer.name, title: viewer.title, role: viewer.role }} notes={notes}>
      {children}
    </AppShell>
  );
}
