import { AppShell } from "@/components/shell/AppShell";
import { getInbox } from "@/lib/data";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const { now, list } = await getInbox(viewer);
  return (
    <AppShell now={now} inboxCount={list.length} viewer={{ id: viewer.id, name: viewer.name, title: viewer.title, role: viewer.role }}>
      {children}
    </AppShell>
  );
}
