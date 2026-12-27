import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

export const ENTITLEMENT: Record<string, number> = { "Annual leave": 20, "Sick leave": 10 };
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
  return Object.entries(ENTITLEMENT).map(([type, entitled]) => {
    const mine = rows.filter((r) => r.type === type && r.createdAt >= "2027-01-01");
    const taken = mine.filter((r) => r.stage === "done").reduce((s, r) => s + daysIn(r.details, r.title), 0);
    const booked = mine.filter((r) => !["done", "rejected"].includes(r.stage)).reduce((s, r) => s + daysIn(r.details, r.title), 0);
    return { type, entitled, taken, booked, left: entitled - taken - booked };
  });
}
