import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

export const ENTITLEMENT: Record<string, number> = { "Annual leave": 20, "Sick leave": 10 };
import { getSetting } from "./settings";
export const getPolicy = () => getSetting("leave_policy");
const daysIn = (details: string, title: string) => {
  try {
    const d = JSON.parse(details || "{}");
    if (d.Days) return Number(d.Days);
  } catch {}
  return Number(/(\d+) days?/.exec(title)?.[1] ?? 0);
};

/** Balances for the 2027 leave year: taken (approved), booked (pending), left. */
export async function getBalances(employeeId: string) {
  const rows = await db.select().from(schema.requests)
    .where(and(eq(schema.requests.requesterId, employeeId), inArray(schema.requests.type, Object.keys(ENTITLEMENT)))).all();
  const policy = await getPolicy();
  return Object.entries(policy).map(([type, entitled]) => {
    const mine = rows.filter((r) => r.type === type && r.createdAt >= "2027-01-01");
    const taken = mine.filter((r) => r.stage === "done").reduce((s, r) => s + daysIn(r.details, r.title), 0);
    const booked = mine.filter((r) => !["done", "rejected"].includes(r.stage)).reduce((s, r) => s + daysIn(r.details, r.title), 0);
    return { type, entitled, taken, booked, left: entitled - taken - booked };
  });
}

export type Span = { requestId: string; employeeId: string; from: string; to: string; status: "approved" | "pending"; title: string };

/** Every approved or pending leave with dates. */
export async function getLeaveSpans(employeeIds?: string[]) {
  const rows = await db.select().from(schema.requests).where(inArray(schema.requests.type, Object.keys(ENTITLEMENT))).all();
  const spans: Span[] = [];
  for (const r of rows) {
    if (r.stage === "rejected") continue;
    if (employeeIds && !employeeIds.includes(r.requesterId)) continue;
    let d: Record<string, string> = {};
    try { d = JSON.parse(r.details || "{}"); } catch {}
    if (!d._from || !d._to) continue;
    spans.push({ requestId: r.id, employeeId: r.requesterId, from: d._from, to: d._to, status: r.stage === "done" ? "approved" : "pending", title: r.title });
  }
  return spans;
}

/** Other people on the same team or department who are off on any of the same days. */
export async function overlapsFor(requestId: string) {
  const r = await db.select().from(schema.requests).where(eq(schema.requests.id, requestId)).get();
  if (!r) return [];
  const people = await db.select().from(schema.employees).all();
  const me = people.find((p) => p.id === r.requesterId);
  if (!me) return [];
  const peers = people.filter((p) => p.id !== me.id && (p.departmentId === me.departmentId || (me.managerId && p.managerId === me.managerId))).map((p) => p.id);
  const spans = await getLeaveSpans([me.id, ...peers]);
  const mine = spans.find((s) => s.requestId === requestId);
  if (!mine) return [];
  return spans
    .filter((s) => s.employeeId !== me.id && s.from <= mine.to && s.to >= mine.from)
    .map((s) => ({ ...s, name: people.find((p) => p.id === s.employeeId)?.name ?? "" }));
}
