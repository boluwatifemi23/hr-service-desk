import { AddDept, DeptHead } from "@/components/admin/Controls";
import { Avatar, Card, CardHead } from "@/components/ui";
import { db, schema } from "@/db";

export const metadata = { title: "Settings · Departments" };

export default async function Departments() {
  const [depts, people] = await Promise.all([db.select().from(schema.departments).all(), db.select().from(schema.employees).all()]);
  return (
    <Card className="p-5 md:p-6">
      <CardHead title="Departments" sub="The head of a department approves their team's requests at the manager step." action={<AddDept />} />
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {depts.map((d) => {
          const team = people.filter((p) => p.departmentId === d.id);
          return (
            <div key={d.id} className="rounded-2xl border border-line p-4">
              <div className="flex items-center justify-between"><p className="font-display text-lg font-semibold">{d.name}</p><span className="text-sm text-muted">{team.length} {team.length === 1 ? "person" : "people"}</span></div>
              <div className="mt-3 flex -space-x-2">{team.slice(0, 7).map((p) => <span key={p.id} className="rounded-full ring-2 ring-white"><Avatar name={p.name} size={30} /></span>)}{team.length > 7 && <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-paper text-xs font-semibold ring-2 ring-white">+{team.length - 7}</span>}</div>
              <div className="mt-4 text-sm"><p className="mb-1.5 text-muted">Head of department</p><DeptHead id={d.id} managerId={d.managerId ?? ""} people={people.filter((p) => p.role !== "staff" || p.departmentId === d.id).map((p) => ({ value: p.id, label: p.name }))} /></div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
