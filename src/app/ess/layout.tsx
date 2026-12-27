import type { Metadata } from "next";
import { EssShell } from "@/components/ess/EssShell";
import { getInbox, getNotifications } from "@/lib/data";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "People portal", template: "%s · Northwind People" } };

export default async function EssLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const [{ now, list }, notes] = await Promise.all([getInbox(viewer), getNotifications(viewer.id, 10)]);
  return (
    <EssShell now={now} viewer={{ id: viewer.id, name: viewer.name, role: viewer.role, teamPending: viewer.role === "manager" ? list.length : 0 }} notes={notes}>
      {children}
    </EssShell>
  );
}
