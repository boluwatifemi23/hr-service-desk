"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db, schema } from "@/db";
import { advanceDemoDay, getNow, nextRequestId, runAutomations } from "./automation";
import { canDecide } from "./permissions";
import { PERSONAS } from "./personas";
import { seedDemo } from "./seed";
import { getViewer } from "./viewer";
import { getBalances, ENTITLEMENT } from "./leave";
import { notifyRequest } from "./notify";

const { requests, requestEvents, automationLog, routes } = schema;

export async function setViewAs(id: string) {
  const p = PERSONAS.find((x) => x.id === id);
  if (!p) return { home: "/dashboard" };
  (await cookies()).set("viewAs", id, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { home: p.home };
}

export async function resetDemo() {
  await seedDemo();
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function advanceDay() {
  const result = await advanceDemoDay();
  revalidatePath("/", "layout");
  return result;
}

export async function decide(id: string, decision: "approve" | "reject", reason?: string) {
  const v = await getViewer();
  const now = await getNow();
  const r = await db.select().from(requests).where(eq(requests.id, id)).get();
  if (!r) return { ok: false, error: "Request not found." };
  if (!canDecide(v, r)) return { ok: false, error: "You can't act on this request at its current step." };

  if (decision === "reject") {
    const why = (reason ?? "").trim();
    if (why.length < 5) return { ok: false, error: "Please give a reason the requester will understand." };
    await db.update(requests).set({ stage: "rejected", resolvedAt: now, assigneeId: null }).where(eq(requests.id, id));
    await db.insert(requestEvents).values({ requestId: id, actor: v.name, kind: "rejected", message: `Rejected: ${why}`, at: now });
    await db.insert(automationLog).values({ rule: "notify", message: `emailed the requester that ${id} was not approved, with ${v.name}'s reason`, requestId: id, at: now });
    await notifyRequest("rejected", id, now, { by: v.name, reason: why });
  } else {
    const route = await db.select().from(routes).where(eq(routes.type, r.type)).get();
    const steps: string[] = route ? JSON.parse(route.steps) : ["hr"];
    const next = steps[steps.indexOf(r.stage) + 1];
    const asWho = v.role === "manager" ? "Approved as line manager" : v.role === "head_hr" ? "Approved after escalation" : "Approved";
    await db.insert(requestEvents).values({ requestId: id, actor: v.name, kind: "approved", message: asWho, at: now });
    if (next) {
      const assigneeId = next === "payroll" ? "e-musa" : next === "hr" ? "e-amaka" : null;
      await db.update(requests).set({ stage: next as "hr" | "payroll", assigneeId, stageSince: now, remindedAt: null, escalated: false }).where(eq(requests.id, id));
      const who = next === "payroll" ? "Musa Ibrahim (Payroll)" : "Amaka Eze (HR)";
      await db.insert(requestEvents).values({ requestId: id, actor: "System", kind: "routed", message: `Routed to ${who}`, at: now });
      await db.insert(automationLog).values({ rule: "route", message: `moved ${id} to ${who} after ${v.name} approved`, requestId: id, at: now });
      await notifyRequest("approved", id, now, { by: v.name, nextName: who });
      await notifyRequest("routed", id, now);
    } else {
      await db.update(requests).set({ stage: "done", resolvedAt: now, assigneeId: null }).where(eq(requests.id, id));
      const letter = r.type.toLowerCase().includes("letter");
      await db.insert(automationLog).values({
        rule: "notify",
        message: letter ? `generated the ${r.type.toLowerCase()} PDF for ${id} and emailed it to the requester` : r.type.includes("leave") ? `approved ${id}, updated the leave balance and told the requester` : `told the requester that ${id} is done and updated the record`,
        requestId: id, at: now,
      });
      await notifyRequest("done", id, now);
    }
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export type NewRequest = { type: string; title: string; details: Record<string, string>; missingDocs: boolean; days?: number };

export async function createRequest(input: NewRequest) {
  const v = await getViewer();
  if (v.role === "head_hr") return { ok: false as const, error: "The Head of HR view is read-only for requests." };
  const route = await db.select().from(routes).where(eq(routes.type, input.type)).get();
  if (!route) return { ok: false as const, error: "Unknown request type." };
  const missing = Object.entries(input.details).filter(([k, val]) => !String(val).trim() && !k.endsWith("(optional)"));
  if (missing.length) return { ok: false as const, error: `Please fill in: ${missing.map(([k]) => k).join(", ")}.` };
  if (ENTITLEMENT[input.type]) {
    const days = input.days ?? 0;
    if (days < 1) return { ok: false as const, error: "Pick dates that include at least one working day." };
    const bal = (await getBalances(v.id)).find((b) => b.type === input.type)!;
    if (days > bal.left) return { ok: false as const, error: `You have ${bal.left} ${input.type.toLowerCase()} days left, so ${days} days can't be requested (R-03).` };
  }
  const now = await getNow();
  const id = await nextRequestId(now);
  const details = Object.fromEntries(Object.entries(input.details).filter(([, val]) => String(val).trim()).map(([k, val]) => [k.replace(" (optional)", ""), val]));
  if (input.days) details.Days = String(input.days);
  await db.insert(requests).values({
    id, type: input.type, title: input.title, requesterId: v.id, stage: "submitted", createdAt: now, stageSince: now,
    details: JSON.stringify(details), missingDocs: input.missingDocs,
  });
  await db.insert(requestEvents).values({ requestId: id, actor: v.name, kind: "submitted", message: input.missingDocs ? "Submitted the request (a document is to follow)" : "Submitted the request", at: now });
  await notifyRequest("received", id, now);
  await runAutomations(now); // routes it to the first approver straight away
  revalidatePath("/", "layout");
  return { ok: true as const, id };
}

export async function markRead(id: number) {
  const v = await getViewer();
  const n = await db.select().from(schema.notifications).where(eq(schema.notifications.id, id)).get();
  if (n && n.recipientId === v.id) await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.id, id));
  revalidatePath("/", "layout");
}

export async function markAllRead() {
  const v = await getViewer();
  await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.recipientId, v.id));
  revalidatePath("/", "layout");
}
