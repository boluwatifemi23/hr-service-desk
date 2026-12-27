import { RouteEditor, SelectSave } from "@/components/admin/Controls";
import { Card, CardHead } from "@/components/ui";
import { db, schema } from "@/db";
import { getEscalateTo } from "@/lib/settings";
import { fmtDay, HOLIDAYS } from "@/lib/time";

export const metadata = { title: "Settings · Approval routes" };
const NAMES: Record<string, string> = { "01-01": "New Year's Day", "03-29": "Good Friday", "03-30": "Easter Monday", "05-01": "Workers' Day", "06-12": "Democracy Day", "10-01": "Independence Day", "12-25": "Christmas Day", "12-26": "Boxing Day" };

export default async function Routes() {
  const [routes, people, esc] = await Promise.all([db.select().from(schema.routes).all(), db.select().from(schema.employees).all(), getEscalateTo()]);
  const hr = people.filter((p) => p.role === "head_hr" || p.role === "hr_admin");
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
      <Card className="p-5 md:p-6">
        <CardHead title="Who approves what" sub="Tap a step to add or remove it. HR always signs off. 1 working day is 9 working hours." />
        <div className="mt-2">
          {routes.map((r) => <RouteEditor key={r.type} type={r.type} steps={JSON.parse(r.steps)} remind={r.remindHours / 9} escalate={r.escalateHours / 9} />)}
        </div>
      </Card>
      <div className="flex flex-col gap-6">
        <Card className="p-5">
          <CardHead title="When a request is late" sub="Escalations and their emails go to this person." />
          <div className="mt-4"><SelectSave label="Escalation contact" action="escalate" value={esc} options={hr.map((p) => ({ value: p.id, label: `${p.name} · ${p.title}` }))} /></div>
        </Card>
        <Card className="p-5">
          <CardHead title="Working hours" sub="Reminders and escalations only count these hours." />
          <p className="mt-3 font-display text-2xl font-semibold">Mon–Fri, 8:00–17:00</p>
          <p className="text-sm text-muted">Africa/Lagos time</p>
        </Card>
        <Card className="p-5">
          <CardHead title="Public holidays 2027" sub="The clock pauses on these days." />
          <ul className="mt-3 divide-y divide-line text-sm">
            {HOLIDAYS.map((d) => <li key={d} className="flex justify-between py-2"><span>{NAMES[d.slice(5)]}</span><span className="text-muted">{fmtDay(d + "T09:00")}</span></li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}
