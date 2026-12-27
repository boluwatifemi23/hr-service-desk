import { People, type Person } from "@/components/directory/People";
import { PageTitle } from "@/components/ui";
import { db, schema } from "@/db";
import { getNow } from "@/lib/automation";
import { getBalances, getLeaveSpans } from "@/lib/leave";
import { addDays } from "@/lib/time";

export const metadata = { title: "Directory" };

export default async function Directory({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const [emps, depts, now, spans] = await Promise.all([db.select().from(schema.employees).all(), db.select().from(schema.departments).all(), getNow(), getLeaveSpans()]);
  const today = now.slice(0, 10);
  const recent = addDays(now, -30).slice(0, 10);
  const dname = new Map(depts.map((d) => [d.id, d.name]));
  const people: Person[] = await Promise.all(
    emps.sort((a, b) => a.name.localeCompare(b.name)).map(async (e) => ({
      id: e.id, name: e.name, title: e.title, email: e.email, dept: dname.get(e.departmentId) ?? "", deptId: e.departmentId, managerId: e.managerId, startDate: e.startDate, birthday: e.birthday, role: e.role,
      annualLeft: (await getBalances(e.id)).find((b) => b.type === "Annual leave")?.left ?? 0,
      onLeave: spans.some((s) => s.employeeId === e.id && s.status === "approved" && s.from <= today && s.to >= today),
      isNew: e.startDate >= recent,
    })),
  );
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow={`${people.length} people in ${depts.length} departments`} title="Directory" />
      <People initialQ={q} people={people} depts={depts.map((d) => ({ id: d.id, name: d.name }))} />
    </div>
  );
}
