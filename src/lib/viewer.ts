import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { DEFAULT_PERSONA, PERSONAS, isHR, type Role } from "./personas";

export type Viewer = typeof schema.employees.$inferSelect & { role: Role; home: string };

export async function getViewer(): Promise<Viewer> {
  const jar = await cookies();
  const id = jar.get("viewAs")?.value;
  const pid = PERSONAS.some((p) => p.id === id) ? id! : DEFAULT_PERSONA;
  const e = await db.select().from(schema.employees).where(eq(schema.employees.id, pid)).get();
  if (!e) throw new Error("Demo data missing. Run npm run db:setup.");
  return { ...e, home: PERSONAS.find((p) => p.id === pid)!.home };
}

/** Sends people who may not see a page to their own home page. */
export async function requireRole(...roles: Role[]) {
  const v = await getViewer();
  if (!roles.includes(v.role)) redirect(v.home);
  return v;
}
export { isHR };
