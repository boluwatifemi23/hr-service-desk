import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RequestDetail } from "@/components/RequestDetail";
import { Tracker } from "@/components/Tracker";
import { Card } from "@/components/ui";
import { getRequest } from "@/lib/data";
import { canDecide } from "@/lib/permissions";
import { getViewer } from "@/lib/viewer";

const STEP: Record<string, string> = { manager: "Manager", hr: "HR", payroll: "Payroll" };

export default async function EssRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  const data = await getRequest(id);
  if (!data) notFound();
  const mine = data.item.requesterId === viewer.id;
  const myTeam = viewer.role === "manager" && data.requester?.managerId === viewer.id;
  if (!mine && !myTeam) notFound(); // the portal shows only your own and your team's requests
  const r = data.item;
  const labels = ["Sent", ...data.steps.map((s) => STEP[s]), r.type.includes("letter") ? "Letter sent" : "Done"];
  const approvals = data.events.filter((e) => e.kind === "approved").length;
  const current = r.stage === "submitted" ? 0 : r.stage === "done" ? labels.length - 1 : r.stage === "rejected" ? Math.min(labels.length - 2, 1 + approvals) : data.steps.indexOf(r.stage) + 1;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href={mine ? "/ess/requests" : "/ess/team"} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-pine-700 hover:underline"><ArrowLeft size={16} /> {mine ? "My requests" : "Team"}</Link>
      {mine && (
        <Card className="p-5">
          <p className="text-sm font-semibold text-muted">Where it is now</p>
          <Tracker labels={labels} current={current} done={r.stage === "done"} rejected={r.stage === "rejected"} />
          {r.stage === "done" && r.type.toLowerCase().includes("letter") && (
            <a href={`/api/letters/${r.id}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-saffron-400 font-semibold text-pine-950 sm:w-auto sm:px-6">Download your letter (PDF)</a>
          )}
        </Card>
      )}
      <RequestDetail data={data} canAct={canDecide(viewer, r)} canDownload={mine} />
    </div>
  );
}
