import { desc, eq, inArray } from "drizzle-orm";
import { getSetting } from "./settings";
import { db, schema } from "@/db";
import { getNow } from "./automation";
import type { Viewer } from "./viewer";
import { overlapsFor } from "./leave";
import { addDays, monthLabel, parse, workingHoursBetween } from "./time";

const { requests, requestEvents, automationLog, employees, departments, routes } = schema;
export type Employee = typeof employees.$inferSelect;
export type Request = typeof requests.$inferSelect;
export type RequestEvent = typeof requestEvents.$inferSelect;

import { OPEN, STAGE_LABEL } from "./constants";
export { OPEN, STAGE_LABEL };

export async function getPeople() {
  const list = await db.select().from(employees).all();
  return new Map(list.map((e) => [e.id, e]));
}

export type QueueItem = Request & { requester: string; dept: string; assignee: string; waited: number };

async function decorate(rows: Request[], now: string): Promise<QueueItem[]> {
  const people = await getPeople();
  const depts = new Map((await db.select().from(departments).all()).map((d) => [d.id, d.name]));
  return rows.map((r) => {
    const p = people.get(r.requesterId);
    return {
      ...r,
      requester: p?.name ?? "Unknown",
      dept: depts.get(p?.departmentId ?? "") ?? "",
      assignee: r.assigneeId ? people.get(r.assigneeId)?.name ?? "" : "",
      waited: r.stage === "done" || r.stage === "rejected" ? 0 : workingHoursBetween(r.stageSince, now),
    };
  });
}

export async function getDashboard() {
  const now = await getNow();
  const all = await db.select().from(requests).all();
  const open = all.filter((r) => (OPEN as readonly string[]).includes(r.stage));
  const routeMap = new Map((await db.select().from(routes).all()).map((r) => [r.type, r]));
  const overdue = open.filter((r) => {
    const rt = routeMap.get(r.type);
    return rt ? workingHoursBetween(r.stageSince, now) >= rt.escalateHours : false;
  });

  // Average working days to resolve, this month (last 30 days).
  const since = addDays(now, -30);
  const resolved = all.filter((r) => r.resolvedAt && r.resolvedAt >= since);
  const avgDays = resolved.length
    ? resolved.reduce((s, r) => s + workingHoursBetween(r.createdAt, r.resolvedAt!), 0) / resolved.length / 9
    : 0;

  // 8-week trend: average days to resolve and volume opened vs closed.
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = addDays(now, -7 * (7 - i));
    const start = addDays(end, -7);
    const closed = all.filter((r) => r.resolvedAt && r.resolvedAt > start && r.resolvedAt <= end);
    const opened = all.filter((r) => r.createdAt > start && r.createdAt <= end);
    const avg = closed.length ? closed.reduce((s, r) => s + workingHoursBetween(r.createdAt, r.resolvedAt!), 0) / closed.length / 9 : 0;
    return { label: monthLabel(end), avg: Math.round(avg * 10) / 10, opened: opened.length, closed: closed.length };
  });

  const stages = (["submitted", "manager", "hr", "payroll"] as const).map((s) => ({ stage: STAGE_LABEL[s], count: open.filter((r) => r.stage === s).length }));
  const mixMap = new Map<string, number>();
  for (const r of all.filter((r) => r.createdAt >= since)) {
    const k = r.type.includes("letter") ? "Letters" : r.type.includes("leave") ? "Leave" : r.type.startsWith("Record") ? "Record updates" : r.type.includes("Payslip") ? "Payslip queries" : "ID cards";
    mixMap.set(k, (mixMap.get(k) ?? 0) + 1);
  }

  const queue = (await decorate(open.filter((r) => r.stage === "hr" || r.escalated), now)).sort((a, b) => Number(b.escalated) - Number(a.escalated) || b.waited - a.waited).slice(0, 8);
  const feed = await db.select().from(automationLog).orderBy(desc(automationLog.at), desc(automationLog.id)).limit(10).all();

  const people = await db.select().from(employees).all();
  const allTasks = await db.select().from(schema.onboardingTasks).all();
  const newHires = people.filter((e) => e.startDate >= addDays(now, -21) && e.startDate <= addDays(now, 21)).sort((a, b) => a.startDate.localeCompare(b.startDate)).map((e) => {
    const t = allTasks.filter((x) => x.hireId === e.id);
    return { ...e, onboardingPct: t.length ? Math.round((t.filter((x) => x.doneAt).length / t.length) * 100) : e.onboardingPct };
  });
  const celebrations = celebrationsFrom(people, now);

  return {
    now,
    kpis: { open: open.length, overdue: overdue.length, avgDays: Math.round(avgDays * 10) / 10, missingDocs: open.filter((r) => r.missingDocs).length, resolvedMonth: resolved.length },
    weeks, stages, mix: [...mixMap.entries()].map(([label, value]) => ({ label, value })), queue, feed, newHires, celebrations,
  };
}

export async function getRequests(v: Viewer, opts: { stage?: string; q?: string }) {
  const now = await getNow();
  let rows = await db.select().from(requests).orderBy(desc(requests.createdAt)).all();
  if (v.role === "manager") {
    const team = new Set((await db.select().from(employees).where(eq(employees.managerId, v.id)).all()).map((e) => e.id));
    rows = rows.filter((r) => team.has(r.requesterId) || r.requesterId === v.id);
  }
  if (opts.stage === "open") rows = rows.filter((r) => (OPEN as readonly string[]).includes(r.stage));
  else if (opts.stage === "escalated") rows = rows.filter((r) => r.escalated && (OPEN as readonly string[]).includes(r.stage));
  else if (opts.stage === "closed") rows = rows.filter((r) => r.stage === "done" || r.stage === "rejected");
  let list = await decorate(rows, now);
  if (opts.q) {
    const q = opts.q.toLowerCase();
    list = list.filter((r) => [r.id, r.title, r.requester, r.dept, r.type].some((v) => v.toLowerCase().includes(q)));
  }
  return { now, list };
}

/** What is waiting on this viewer: HR sees HR and payroll steps, a manager their team's leave, the Head of HR escalations. */
export async function getInbox(v: Viewer) {
  const now = await getNow();
  const rows = await db.select().from(requests).where(inArray(requests.stage, ["hr", "payroll", "manager"])).all();
  const mine = rows.filter((r) => {
    if (r.requesterId === v.id) return false;
    if (v.role === "hr_admin") return r.stage === "hr" || r.stage === "payroll";
    if (v.role === "head_hr") return r.escalated;
    if (v.role === "manager") return r.stage === "manager" && r.assigneeId === v.id;
    return false;
  });
  const list = (await decorate(mine, now)).sort((a, b) => Number(b.escalated) - Number(a.escalated) || b.waited - a.waited);
  return { now, list };
}

export async function getMyRequests(v: Viewer) {
  const now = await getNow();
  const rows = await db.select().from(requests).where(eq(requests.requesterId, v.id)).orderBy(desc(requests.createdAt)).all();
  const list = await decorate(rows, now);
  const routeRows = await db.select().from(routes).all();
  const stepsOf = new Map(routeRows.map((r) => [r.type, JSON.parse(r.steps) as string[]]));
  const events = rows.length ? await db.select().from(requestEvents).where(inArray(requestEvents.requestId, rows.map((r) => r.id))).all() : [];
  const reasons = new Map(events.filter((e) => e.kind === "rejected").map((e) => [e.requestId, e.message]));
  const approvals = (id: string) => events.filter((e) => e.requestId === id && e.kind === "approved").length;
  return { now, list: list.map((r) => ({ ...r, steps: stepsOf.get(r.type) ?? ["hr"], reason: reasons.get(r.id), approvals: approvals(r.id) })) };
}

export async function getRouteTypes() {
  return db.select().from(routes).all();
}

export async function getRequest(id: string) {
  const now = await getNow();
  const row = await db.select().from(requests).where(eq(requests.id, id)).get();
  if (!row) return null;
  const [item] = await decorate([row], now);
  const events = await db.select().from(requestEvents).where(eq(requestEvents.requestId, id)).orderBy(desc(requestEvents.at), desc(requestEvents.id)).all();
  const route = await db.select().from(routes).where(eq(routes.type, row.type)).get();
  const requester = await db.select().from(employees).where(eq(employees.id, row.requesterId)).get();
  const overlaps = row.type.includes("leave") && !["done", "rejected"].includes(row.stage) ? await overlapsFor(id) : [];
  const messages = await db.select().from(schema.outbox).where(eq(schema.outbox.requestId, id)).orderBy(desc(schema.outbox.at), desc(schema.outbox.id)).all();
  return { now, item, events, steps: route ? (JSON.parse(route.steps) as string[]) : ["hr"], requester, messages, overlaps, signatory: await getSetting("signatory") };
}

export function celebrationsFrom(people: Employee[], now: string) {
  const soon = Array.from({ length: 14 }, (_, i) => addDays(now, i).slice(5, 10));
  return people
    .flatMap((e) => {
      const out: { name: string; what: string; when: string; order: number }[] = [];
      const bi = soon.indexOf(e.birthday);
      if (bi >= 0) out.push({ name: e.name, what: "Birthday", when: bi === 0 ? "Today" : monthLabel(addDays(now, bi)), order: bi });
      const ai = soon.indexOf(e.startDate.slice(5, 10));
      const years = parse(now).getUTCFullYear() - parse(e.startDate).getUTCFullYear();
      if (ai >= 0 && years > 0) out.push({ name: e.name, what: `${years}-year work anniversary`, when: ai === 0 ? "Today" : monthLabel(addDays(now, ai)), order: ai });
      return out;
    })
    .sort((a, b) => a.order - b.order)
    .slice(0, 5);
}

export async function getEssHome(v: Viewer) {
  const now = await getNow();
  const people = await db.select().from(employees).all();
  const me = people.find((p) => p.id === v.id)!;
  const manager = me.managerId ? people.find((p) => p.id === me.managerId) : undefined;
  const team = people.filter((p) => p.managerId === v.id);
  const dept = await db.select().from(departments).where(eq(departments.id, me.departmentId)).get();
  return { now, me, manager, team, dept: dept?.name ?? "", celebrations: celebrationsFrom(people, now) };
}

export async function getTeam(v: Viewer) {
  const now = await getNow();
  const team = await db.select().from(employees).where(eq(employees.managerId, v.id)).all();
  const ids = team.map((t) => t.id);
  const rows = ids.length ? await db.select().from(requests).where(inArray(requests.requesterId, ids)).orderBy(desc(requests.createdAt)).all() : [];
  const list = await decorate(rows, now);
  return { now, team, pending: list.filter((r) => r.stage === "manager" && r.assigneeId === v.id), recent: list.filter((r) => !(r.stage === "manager" && r.assigneeId === v.id)).slice(0, 8) };
}

export type Note = typeof schema.notifications.$inferSelect;
export type Message = typeof schema.outbox.$inferSelect;

export async function getNotifications(viewerId: string, limit = 8) {
  const { notifications } = schema;
  const items = await db.select().from(notifications).where(eq(notifications.recipientId, viewerId)).orderBy(desc(notifications.at), desc(notifications.id)).limit(limit).all();
  const all = await db.select({ read: notifications.read }).from(notifications).where(eq(notifications.recipientId, viewerId)).all();
  return { items, unread: all.filter((n) => !n.read).length };
}

export async function getOutbox(opts: { channel?: string; toId?: string; requestId?: string; q?: string } = {}) {
  const { outbox } = schema;
  let rows = await db.select().from(outbox).orderBy(desc(outbox.at), desc(outbox.id)).all();
  if (opts.channel === "email" || opts.channel === "teams") rows = rows.filter((m) => m.channel === opts.channel);
  if (opts.toId) rows = rows.filter((m) => m.toId === opts.toId);
  if (opts.requestId) rows = rows.filter((m) => m.requestId === opts.requestId);
  if (opts.q) {
    const q = opts.q.toLowerCase();
    rows = rows.filter((m) => [m.subject, m.toLabel, m.requestId ?? ""].some((x) => x.toLowerCase().includes(q)));
  }
  return rows;
}

export const RULE_LABEL: Record<string, string> = {
  route: "Routing", remind: "Reminders", escalate: "Escalations", docs: "Document chasers", birthday: "Celebrations", notify: "Requester updates", onboarding: "Onboarding", culture: "People & Culture",
};

export async function getActivity(opts: { rule?: string; day?: string; q?: string }) {
  const now = await getNow();
  const all = await db.select().from(automationLog).orderBy(desc(automationLog.at), desc(automationLog.id)).all();
  const counts = Object.keys(RULE_LABEL).map((rule) => ({ rule, label: RULE_LABEL[rule], n: all.filter((a) => a.rule === rule).length })).filter((c) => c.n > 0);
  const days = [...new Set(all.map((a) => a.at.slice(0, 10)))].sort();
  const perDay = days.map((d) => ({ day: d, ...Object.fromEntries(counts.map((c) => [c.rule, all.filter((a) => a.rule === c.rule && a.at.startsWith(d)).length])) }));
  let list = all;
  if (opts.rule) list = list.filter((a) => a.rule === opts.rule);
  if (opts.day) list = list.filter((a) => a.at.startsWith(opts.day!));
  if (opts.q) {
    const q = opts.q.toLowerCase();
    list = list.filter((a) => a.message.toLowerCase().includes(q) || (a.requestId ?? "").toLowerCase().includes(q));
  }
  return { now, list, counts, days, perDay, total: all.length };
}

export async function getOnboarding() {
  const now = await getNow();
  const tasks = await db.select().from(schema.onboardingTasks).all();
  const people = await getPeople();
  const hires = [...new Set(tasks.map((t) => t.hireId))].map((id) => {
    const e = people.get(id)!;
    const list = tasks.filter((t) => t.hireId === id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const done = list.filter((t) => t.doneAt).length;
    return {
      ...e, manager: people.get(e.managerId ?? "")?.name ?? "", tasks: list, done, total: list.length,
      pct: Math.round((done / list.length) * 100), overdue: list.filter((t) => !t.doneAt && t.dueDate < now.slice(0, 10)).length,
    };
  }).sort((a, b) => a.startDate.localeCompare(b.startDate));
  return { now, hires };
}

export async function getDocuments() {
  const now = await getNow();
  const docs = await db.select().from(schema.staffDocuments).all();
  const people = await getPeople();
  const depts = new Map((await db.select().from(departments).all()).map((d) => [d.id, d.name]));
  const rows = [...people.values()].map((e) => {
    const mine = docs.filter((d) => d.employeeId === e.id);
    const verified = mine.filter((d) => d.status === "verified").length;
    return { ...e, dept: depts.get(e.departmentId) ?? "", docs: mine, verified, pct: Math.round((verified / Math.max(1, mine.length)) * 100), lastReminded: mine.map((d) => d.remindedAt).filter(Boolean).sort().at(-1) ?? null };
  }).sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name));
  return { now, rows };
}

export async function getMyDocuments(employeeId: string) {
  return db.select().from(schema.staffDocuments).where(eq(schema.staffDocuments.employeeId, employeeId)).all();
}
