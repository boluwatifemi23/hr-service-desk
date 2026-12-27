import Link from "next/link";
import { ArrowLeft, PartyPopper } from "lucide-react";
import { RequestDetail } from "@/components/RequestDetail";
import { Card, PageTitle, StatusBadge } from "@/components/ui";
import { getInbox, getRequest } from "@/lib/data";
import { waitingLabel } from "@/lib/time";
import { requireRole } from "@/lib/viewer";
import { canDecide } from "@/lib/permissions";
import { ROLE_LABEL } from "@/lib/personas";

export const metadata = { title: "Approvals" };

export default async function Approvals({ searchParams }: { searchParams: Promise<{ id?: string; f?: string }> }) {
  const { id, f } = await searchParams;
  const viewer = await requireRole("hr_admin", "head_hr", "manager");
  const { list: all } = await getInbox(viewer);
  const filters = [
    { key: "all", label: "All", n: all.length },
    { key: "escalated", label: "Escalated", n: all.filter((r) => r.escalated).length },
    { key: "letters", label: "Letters", n: all.filter((r) => r.type.includes("letter")).length },
    { key: "leave", label: "Leave", n: all.filter((r) => r.type.includes("leave")).length },
  ];
  const list = all.filter((r) => (f === "escalated" ? r.escalated : f === "letters" ? r.type.includes("letter") : f === "leave" ? r.type.includes("leave") : true));
  const selectedId = id && list.some((r) => r.id === id) ? id : list[0]?.id;
  const detail = selectedId ? await getRequest(selectedId) : null;
  const q = (x: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ f, id, ...x }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow={`Approvals · viewing as ${viewer.name}, ${ROLE_LABEL[viewer.role]}`} title={viewer.role === "head_hr" ? "Escalated to you" : "Waiting on you"}>
        <nav className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1" aria-label="Filters">
          {filters.map((x) => {
            const active = (f ?? "all") === x.key;
            return (
              <Link key={x.key} href={q({ f: x.key === "all" ? undefined : x.key, id: undefined })} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white hover:border-pine-300"}`}>
                {x.label} · {x.n}
              </Link>
            );
          })}
        </nav>
      </PageTitle>

      {list.length === 0 ? (
        <Card className="grid place-items-center gap-3 p-12 text-center">
          <PartyPopper className="text-saffron-500" size={40} />
          <p className="font-display text-2xl font-semibold">Inbox zero</p>
          <p className="text-muted">{viewer.role === "head_hr" ? "Nothing has been escalated. Press “+1 working day” and late requests will land here." : "Nothing is waiting on you. Press “+1 working day” to see new requests arrive."}</p>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr] xl:grid-cols-[380px_1fr]">
          <Card className={`overflow-hidden ${id ? "hidden lg:block" : ""} lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto`}>
            <ul className="divide-y divide-line">
              {list.map((r) => {
                const active = r.id === selectedId;
                return (
                  <li key={r.id}>
                    <Link href={q({ id: r.id })} scroll={false} className={`relative block px-5 py-4 transition ${active ? "bg-pine-50" : "hover:bg-paper"}`}>
                      {active && <span className="absolute inset-y-0 left-0 w-1 bg-pine-700" />}
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-semibold">{r.title}</p>
                        <span className="font-mono text-[11px] text-muted">{r.id}</span>
                      </div>
                      <p className="text-sm text-muted">{r.requester}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <StatusBadge stage={r.stage} escalated={r.escalated} reminded={!!r.remindedAt} />
                        waiting {waitingLabel(r.waited)}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <div className={`min-w-0 ${id ? "" : "hidden lg:block"}`}>
            {id && <Link href={q({ id: undefined })} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-pine-700 lg:hidden"><ArrowLeft size={16} /> Back to inbox</Link>}
            {detail && <RequestDetail key={detail.item.id + detail.item.stage} data={detail} canAct={canDecide(viewer, detail.item)} canDownload />}
          </div>
        </div>
      )}
    </div>
  );
}
