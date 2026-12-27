import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RequestDetail } from "@/components/RequestDetail";
import { getRequest } from "@/lib/data";
import { getViewer } from "@/lib/viewer";
import { canDecide, canSeeRequest } from "@/lib/permissions";

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  const data = await getRequest(id);
  if (!data || !canSeeRequest(viewer, data.item, data.requester)) notFound();
  const back = viewer.role === "staff" ? { href: "/me", label: "My requests" } : { href: "/requests", label: "All requests" };
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-4">
      <Link href={back.href} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-pine-700 hover:underline"><ArrowLeft size={16} /> {back.label}</Link>
      <RequestDetail data={data} canAct={canDecide(viewer, data.item)} canDownload />
    </div>
  );
}
