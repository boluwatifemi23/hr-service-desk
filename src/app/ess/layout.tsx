import type { Metadata } from "next";
import { EssShell } from "@/components/ess/EssShell";
import { getInbox } from "@/lib/data";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "People portal", template: "%s · Northwind People" } };

export default async function EssLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const { now, list } = await getInbox(viewer);
  return (
    <EssShell now={now} viewer={{ id: viewer.id, name: viewer.name, role: viewer.role, teamPending: viewer.role === "manager" ? list.length : 0 }}>
      {children}
    </EssShell>
  );
}
