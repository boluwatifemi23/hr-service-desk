import { TourLink } from "@/components/tour/TourLink";
import { CalendarDays, Clock, FileCheck2, FileWarning, Mail, UserRound, Users } from "lucide-react";
import { UploadDoc } from "@/components/ess/UploadDoc";
import { getMyDocuments } from "@/lib/data";
import { DOC_LABEL } from "@/lib/notify";
import { Avatar, Card } from "@/components/ui";
import { Stagger, StaggerItem } from "@/components/motion";
import { getEssHome, getMyRequests } from "@/lib/data";
import { getBalances } from "@/lib/leave";
import { ROLE_LABEL } from "@/lib/personas";
import { fmtDay, monthLabel } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "Profile" };

export default async function Profile() {
  const viewer = await getViewer();
  const [{ me, manager, team, dept }, { list }, balances, docs] = await Promise.all([getEssHome(viewer), getMyRequests(viewer), getBalances(viewer.id), getMyDocuments(viewer.id)]);
  const missing = list.filter((r) => r.missingDocs && !["done", "rejected"].includes(r.stage));
  const facts = [
    { icon: UserRound, k: "Role", v: `${me.title} · ${ROLE_LABEL[viewer.role]}` },
    { icon: Users, k: "Department", v: dept },
    { icon: UserRound, k: "Manager", v: manager?.name ?? "—" },
    { icon: CalendarDays, k: "Started", v: fmtDay(me.startDate + "T09:00") + " " + me.startDate.slice(0, 4) },
    { icon: CalendarDays, k: "Birthday", v: monthLabel(`2027-${me.birthday}T09:00`) },
    { icon: Mail, k: "Work email", v: me.email },
  ];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <Avatar name={me.name} size={84} />
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{me.name}</h1>
          <p className="text-muted">{me.title} · {dept}</p>
        </div>
        {team.length > 0 && <p className="rounded-full bg-pine-50 px-3 py-1 text-sm font-semibold text-pine-700">Leads {team.length} people</p>}
        <TourLink variant="ess" />
      </Card>
      <Stagger className="grid gap-3 sm:grid-cols-2">
        {facts.map((f) => (
          <StaggerItem key={f.k}>
            <Card className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700"><f.icon size={18} /></span>
              <div className="min-w-0"><p className="text-xs text-muted">{f.k}</p><p className="truncate font-semibold">{f.v}</p></div>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
      <Card className="p-5">
        <h2 className="font-display text-lg font-semibold">Leave this year</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {balances.map((b) => (
            <div key={b.type}>
              <div className="flex justify-between text-sm"><span className="font-semibold">{b.type}</span><span className="text-muted">{b.taken} taken · {b.booked} pending · {b.left} left</span></div>
              <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-stone-100">
                <div className="bg-pine-700" style={{ width: `${(b.taken / b.entitled) * 100}%` }} />
                <div className="bg-saffron-400" style={{ width: `${(b.booked / b.entitled) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">My documents</h2>
          <span className="text-sm text-muted">{docs.filter((d) => d.status === "verified").length} of {docs.length} verified</span>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${d.status === "verified" ? "bg-pine-50 text-pine-700" : d.status === "received" ? "bg-saffron-100 text-saffron-700" : "bg-red-50 text-danger"}`}>
                {d.status === "verified" ? <FileCheck2 size={18} /> : d.status === "received" ? <Clock size={18} /> : <FileWarning size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{DOC_LABEL[d.kind]}</p>
                <p className="truncate text-sm text-muted">{d.status === "verified" ? "Verified by HR" : d.status === "received" ? `Uploaded${d.fileName ? `: ${d.fileName}` : ""} · HR is checking it` : "Missing"}</p>
              </div>
              {d.status === "missing" && <UploadDoc kind={d.kind} />}
            </li>
          ))}
        </ul>
        {missing.map((r) => (
          <p key={r.id} className="mt-3 flex items-center gap-2 rounded-xl bg-saffron-50 p-3 text-sm"><FileWarning size={18} className="text-saffron-700" />A document is still needed for {r.title} ({r.id}).</p>
        ))}
      </Card>
    </div>
  );
}
