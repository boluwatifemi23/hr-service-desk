import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const DEFAULTS = {
  leave_policy: { "Annual leave": 20, "Sick leave": 10 } as Record<string, number>,
  m365: { outlook: true, teams: true, excel: true, sharepoint: false },
  escalate_to: "e-folake",
  signatory: { name: "Amaka Eze", title: "HR Business Partner" },
};
type Key = keyof typeof DEFAULTS;

export async function getSetting<K extends Key>(key: K): Promise<(typeof DEFAULTS)[K]> {
  const row = await db.select().from(schema.settings).where(eq(schema.settings.key, key)).get();
  if (!row) return DEFAULTS[key];
  try { return { ...(DEFAULTS[key] as object), ...JSON.parse(row.value) } as never; } catch { return DEFAULTS[key]; }
}
export async function getEscalateTo() {
  const row = await db.select().from(schema.settings).where(eq(schema.settings.key, "escalate_to")).get();
  return row?.value ?? DEFAULTS.escalate_to;
}

export async function setSetting(key: Key, value: unknown) {
  const v = typeof value === "string" ? value : JSON.stringify(value);
  const has = await db.select().from(schema.settings).where(eq(schema.settings.key, key)).get();
  if (has) await db.update(schema.settings).set({ value: v }).where(eq(schema.settings.key, key));
  else await db.insert(schema.settings).values({ key, value: v });
}

export async function audit(actor: { id: string; name: string }, area: string, action: string, detail: string, at: string) {
  await db.insert(schema.auditLog).values({ actorId: actor.id, actorName: actor.name, area, action, detail, at });
}
