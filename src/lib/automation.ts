import { and, eq, inArray, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { nextWorkingDay, workingHoursBetween, waitingLabel } from "./time";
import { notifyBirthday, notifyOnboardingOverdue, notifyRequest } from "./notify";
import { isNull } from "drizzle-orm";
import { runCultureRules } from "./culture";
import { getEscalateTo } from "./settings";

const { requests, requestEvents, automationLog, routes, employees, settings } = schema;
export const HEAD_OF_HR = "e-folake";
export const HR_OFFICER = "e-amaka";
export const PAYROLL = "e-musa";

export async function getNow() {
  const row = await db.select().from(settings).where(eq(settings.key, "now")).get();
  return row?.value ?? "2027-01-07T09:00";
}

async function log(rule: string, message: string, at: string, requestId?: string) {
  await db.insert(automationLog).values({ rule, message, at, requestId });
}

export function assigneeFor(step: string, managerId: string | null) {
  if (step === "manager") return managerId ?? HR_OFFICER;
  if (step === "payroll") return PAYROLL;
  return HR_OFFICER;
}

/** Next reference in the HR-2027-0001 series; never reused (FR-03). */
export async function nextRequestId(now: string) {
  const year = now.slice(0, 4);
  const ids = (await db.select({ id: requests.id }).from(requests).where(like(requests.id, `HR-${year}-%`)).all()).map((r) => Number(r.id.slice(8)));
  return `HR-${year}-${String(Math.max(0, ...ids) + 1).padStart(4, "0")}`;
}

/** Runs every rule once against the demo clock. Returns how many actions fired. */
export async function runAutomations(now: string) {
  let fired = 0;
  const people = new Map((await db.select().from(employees).all()).map((e) => [e.id, e]));
  const routeMap = new Map((await db.select().from(routes).all()).map((r) => [r.type, r]));
  const open = await db.select().from(requests).where(inArray(requests.stage, ["submitted", "manager", "hr", "payroll"])).all();
  const esc = people.get(await getEscalateTo());
  const escLabel = esc ? `${esc.name}, ${esc.title}` : "the Head of HR";

  for (const r of open) {
    const route = routeMap.get(r.type);
    if (!route) continue;
    const steps: string[] = JSON.parse(route.steps);
    const requester = people.get(r.requesterId);

    // Rule 1: route new requests to the first approver.
    if (r.stage === "submitted") {
      const step = steps[0];
      const assigneeId = assigneeFor(step, requester?.managerId ?? null);
      await db.update(requests).set({ stage: step as "manager" | "hr" | "payroll", assigneeId, stageSince: now }).where(eq(requests.id, r.id));
      const who = people.get(assigneeId)?.name ?? "HR";
      const msg = `routed ${r.id} (${r.title}) to ${who}${steps[0] !== "manager" && r.type.includes("letter") ? " — letters skip the manager step" : ""}`;
      await db.insert(requestEvents).values({ requestId: r.id, actor: "System", kind: "routed", message: `Routed to ${who}`, at: now });
      await log("route", msg, now, r.id);
      await notifyRequest("routed", r.id, now);
      fired++;
      continue;
    }

    const waited = workingHoursBetween(r.stageSince, now);
    const assignee = r.assigneeId ? people.get(r.assigneeId) : undefined;

    // Rule 2: escalate anything stuck past the route's limit.
    if (!r.escalated && waited >= route.escalateHours) {
      await db.update(requests).set({ escalated: true }).where(eq(requests.id, r.id));
      const msg = `escalated ${r.id} to ${escLabel}, after ${waitingLabel(waited)} with ${assignee?.name ?? "the approver"}`;
      await db.insert(requestEvents).values({ requestId: r.id, actor: "System", kind: "escalated", message: `Escalated to ${escLabel}, after ${Math.round(waited)} working hours`, at: now });
      await log("escalate", msg, now, r.id);
      await notifyRequest("escalated", r.id, now, { waited });
      fired++;
      continue;
    }

    // Rule 3: one friendly reminder before escalation.
    if (!r.remindedAt && waited >= route.remindHours) {
      await db.update(requests).set({ remindedAt: now }).where(eq(requests.id, r.id));
      const msg = `reminded ${assignee?.name ?? "the approver"} about ${r.id} (${r.title}) — waiting ${waitingLabel(waited)}`;
      await db.insert(requestEvents).values({ requestId: r.id, actor: "System", kind: "reminded", message: `Reminded ${assignee?.name ?? "the approver"} by email and Teams`, at: now });
      await log("remind", msg, now, r.id);
      await notifyRequest("reminded", r.id, now, { waited });
      fired++;
    }

    // Rule 4: chase missing documents once.
    if (r.missingDocs) {
      const chased = await db.select().from(automationLog).where(and(eq(automationLog.rule, "docs"), eq(automationLog.requestId, r.id))).get();
      if (!chased && workingHoursBetween(r.createdAt, now) >= 9) {
        await log("docs", `asked ${requester?.name ?? "the requester"} to upload the missing document for ${r.id}`, now, r.id);
        await notifyRequest("docs", r.id, now);
        fired++;
      }
    }
  }

  // Rule 6: overdue onboarding tasks go back to their owner, once.
  const today0 = now.slice(0, 10);
  const tasks = await db.select().from(schema.onboardingTasks).where(isNull(schema.onboardingTasks.doneAt)).all();
  for (const t of tasks) {
    if (t.dueDate >= today0 || t.chasedAt) continue;
    await db.update(schema.onboardingTasks).set({ chasedAt: now }).where(eq(schema.onboardingTasks.id, t.id));
    const who = await notifyOnboardingOverdue(t, t.hireId, now);
    const hire = people.get(t.hireId);
    await log("onboarding", `flagged "${t.title}" for ${hire?.name} as overdue and notified ${who}`, now);
    fired++;
  }

  // Rule 5: birthday and work-anniversary posts for today.
  const today = now.slice(5, 10);
  for (const e of people.values()) {
    if (e.birthday === today) {
      const done = await db.select().from(automationLog).where(and(eq(automationLog.rule, "birthday"), like(automationLog.message, `%${e.name}%`), like(automationLog.at, `${now.slice(0, 10)}%`))).get();
      if (!done) {
        await log("birthday", `posted a birthday wish for ${e.name} in Teams #general and emailed the ${e.departmentId.replace("d-", "")} team`, now);
        await notifyBirthday(e.id, now);
        fired++;
      }
    }
  }
  fired += await runCultureRules(now);
  return fired;
}

export async function advanceDemoDay() {
  const now = await getNow();
  const next = nextWorkingDay(now);
  await db.update(settings).set({ value: next }).where(eq(settings.key, "now"));
  const fired = await runAutomations(next);
  return { now: next, fired };
}
