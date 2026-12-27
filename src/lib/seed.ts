/* Fills the database with a realistic demo company (Northwind Group).
   Used by `npm run db:setup` and by the in-app "Reset demo" button. */
import { db, schema } from "@/db";
import { runAutomations } from "./automation";
import { notifyRequest } from "./notify";
import { seedCulture } from "./culture";
import { TEMPLATE } from "./people";
import { clearSettingsCache, DEFAULTS } from "./settings";
import { lt } from "drizzle-orm";
import { addDays, isWorkingDay, parse, stamp, leaveSpan } from "./time";

const NOW = "2027-01-07T09:00";
const { departments, employees, requests, requestEvents, automationLog, settings, routes, notifications, outbox, onboardingTasks, staffDocuments, auditLog } = schema;

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];

function addWorkingHours(start: string, hours: number) {
  const d = parse(start);
  let left = hours * 60;
  while (left > 0) {
    d.setUTCMinutes(d.getUTCMinutes() + 30);
    const h = d.getUTCHours() + d.getUTCMinutes() / 60;
    if (isWorkingDay(d) && h > 8 && h <= 17) left -= 30;
  }
  return stamp(d);
}
function randomWorkStamp(fromDaysAgo: number, toDaysAgo: number) {
  for (;;) {
    const d = parse(addDays(NOW, -Math.round(toDaysAgo + rand() * (fromDaysAgo - toDaysAgo))));
    if (!isWorkingDay(d)) continue;
    d.setUTCHours(8 + Math.floor(rand() * 8), rand() < 0.5 ? 0 : 30);
    return stamp(d);
  }
}

const DEPTS = [
  { id: "d-hr", name: "People & HR", managerId: "e-folake" },
  { id: "d-sales", name: "Sales", managerId: "e-kunle" },
  { id: "d-finance", name: "Finance", managerId: "e-aisha" },
  { id: "d-marketing", name: "Marketing", managerId: "e-blessing" },
  { id: "d-ops", name: "Operations", managerId: "e-emeka" },
];

type E = [id: string, name: string, title: string, dept: string, manager: string | null, role: "head_hr" | "hr_admin" | "manager" | "staff", start: string, birthday: string, onboarding?: number];
const PEOPLE: E[] = [
  ["e-folake", "Folake Adebayo", "Head of HR", "d-hr", null, "head_hr", "2019-03-04", "08-21"],
  ["e-amaka", "Amaka Eze", "HR Business Partner", "d-hr", "e-folake", "hr_admin", "2022-06-13", "05-02"],
  ["e-kunle", "Kunle Ajayi", "Head of Sales", "d-sales", null, "manager", "2018-01-15", "11-09"],
  ["e-tunde", "Tunde Bakare", "Sales Manager", "d-sales", "e-kunle", "manager", "2021-01-11", "03-17"],
  ["e-aisha", "Aisha Lawal", "Finance Manager", "d-finance", null, "manager", "2020-09-01", "07-30"],
  ["e-blessing", "Blessing Udo", "Marketing Lead", "d-marketing", null, "manager", "2021-04-06", "01-19"],
  ["e-emeka", "Emeka Obi", "Operations Manager", "d-ops", null, "manager", "2019-11-18", "10-02"],
  ["e-musa", "Musa Ibrahim", "Payroll Officer", "d-finance", "e-aisha", "staff", "2023-01-09", "06-25"],
  ["e-chidinma", "Chidinma Okafor", "Sales Executive", "d-sales", "e-tunde", "staff", "2025-03-03", "01-07"],
  ["e-ifeanyi", "Ifeanyi Nwosu", "Sales Executive", "d-sales", "e-tunde", "staff", "2024-01-12", "01-12"],
  ["e-zainab", "Zainab Bello", "Accountant", "d-finance", "e-aisha", "staff", "2023-07-17", "01-15"],
  ["e-segun", "Segun Adeyemi", "Logistics Officer", "d-ops", "e-emeka", "staff", "2022-02-14", "09-08"],
  ["e-ngozi", "Ngozi Eze", "Content Strategist", "d-marketing", "e-blessing", "staff", "2024-05-20", "04-11"],
  ["e-david", "David Okon", "Account Manager", "d-sales", "e-tunde", "staff", "2023-10-02", "01-10"],
  ["e-halima", "Halima Sani", "Ops Analyst", "d-ops", "e-emeka", "staff", "2025-01-13", "12-03"],
  ["e-tobi", "Tobi Martins", "Brand Designer", "d-marketing", "e-blessing", "staff", "2022-08-29", "02-27"],
  ["e-grace", "Grace Etim", "Credit Controller", "d-finance", "e-aisha", "staff", "2021-01-18", "06-06"],
  ["e-yemi", "Yemi Alade-Johnson", "Field Sales Rep", "d-sales", "e-kunle", "staff", "2024-11-04", "08-14"],
  ["e-uche", "Uche Nnaji", "Fleet Coordinator", "d-ops", "e-emeka", "staff", "2023-04-03", "01-16"],
  ["e-rita", "Rita Akpan", "HR Assistant", "d-hr", "e-folake", "staff", "2025-09-15", "10-28"],
  ["e-femi", "Femi Ogunleye", "Sales Executive", "d-sales", "e-tunde", "staff", "2025-06-02", "05-19"],
  ["e-kemi", "Kemi Oduya", "Social Media Executive", "d-marketing", "e-blessing", "staff", "2024-02-05", "07-07"],
  ["e-sani", "Sani Musa", "Warehouse Supervisor", "d-ops", "e-emeka", "staff", "2020-01-20", "03-03"],
  ["e-ada", "Ada Nwankwo", "Treasury Analyst", "d-finance", "e-aisha", "staff", "2025-10-06", "01-20"],
  ["e-bola", "Bola Fashola", "Sales Executive", "d-sales", "e-tunde", "staff", "2026-12-21", "09-30", 80],
  ["e-funmi", "Funmi Ade", "Marketing Associate", "d-marketing", "e-blessing", "staff", "2027-01-04", "04-23", 45],
  ["e-kelechi", "Kelechi Obi", "Junior Accountant", "d-finance", "e-aisha", "staff", "2027-01-11", "11-15", 20],
  ["e-yusuf", "Yusuf Danjuma", "Operations Associate", "d-ops", "e-emeka", "staff", "2027-01-18", "02-02", 5],
];

const ROUTES = [
  { type: "Annual leave", steps: ["manager", "hr"], remindHours: 18, escalateHours: 27 },
  { type: "Sick leave", steps: ["manager", "hr"], remindHours: 9, escalateHours: 18 },
  { type: "Employment letter", steps: ["hr"], remindHours: 18, escalateHours: 27 },
  { type: "Bank letter", steps: ["hr"], remindHours: 18, escalateHours: 27 },
  { type: "Embassy letter", steps: ["hr"], remindHours: 18, escalateHours: 27 },
  { type: "Record update: bank details", steps: ["hr"], remindHours: 9, escalateHours: 18 },
  { type: "ID card replacement", steps: ["hr"], remindHours: 18, escalateHours: 27 },
  { type: "Payslip query", steps: ["hr", "payroll"], remindHours: 9, escalateHours: 18 },
];
const TITLE: Record<string, () => string> = {
  "Annual leave": () => `Annual leave, ${pick([2, 3, 5, 5, 10])} days`,
  "Sick leave": () => { const n = pick([1, 2, 3]); return `Sick leave, ${n} day${n === 1 ? "" : "s"}`; },
  "Employment letter": () => "Employment letter",
  "Bank letter": () => "Bank letter",
  "Embassy letter": () => "Embassy letter",
  "Record update: bank details": () => "Record update: bank details",
  "ID card replacement": () => "ID card replacement",
  "Payslip query": () => "Payslip query",
};
const TITLE_CACHE: Record<string, string> = {};
// Fixed leave dates so the team calendar shows real clashes (Sales, 20–22 Jan).
const LEAVE_FROM: Record<string, string> = {
  "HR-2027-0151": "2027-01-18", "HR-2027-0160": "2027-01-20", "HR-2027-0171": "2027-01-21", "HR-2027-0162": "2027-02-01",
  "HR-2027-0166": "2027-01-25", "HR-2027-0169": "2027-01-25", "HR-2027-0161": "2027-01-06",
};
const daysOf = (t: string) => Number(/(\d+) days?/.exec(t)?.[1] ?? 0);
const managerOf = (id: string) => PEOPLE.find((p) => p[0] === id)?.[4] ?? "e-folake";
const nameOf = (id: string) => PEOPLE.find((p) => p[0] === id)?.[1] ?? "HR";

export async function seedDemo() {
  seed = 7;
  for (const t of [auditLog, onboardingTasks, staffDocuments, notifications, outbox, requestEvents, automationLog, requests, employees, departments, routes, settings]) await db.delete(t);
  clearSettingsCache();

  await db.insert(departments).values(DEPTS);
  await db.insert(employees).values(
    PEOPLE.map(([id, name, title, departmentId, managerId, role, startDate, birthday, onboardingPct]) => ({
      id, name, title, departmentId, managerId, role, startDate, birthday, onboardingPct: onboardingPct ?? 100,
      email: name.toLowerCase().replace(/[^a-z ]/g, "").split(" ").join(".") + "@northwind.ng",
    })),
  );
  await db.insert(routes).values(ROUTES.map((r) => ({ ...r, steps: JSON.stringify(r.steps) })));
  await db.insert(settings).values([
    { key: "now", value: NOW },
    ...Object.entries(DEFAULTS).map(([key, v]) => ({ key, value: typeof v === "string" ? v : JSON.stringify(v) })),
  ]);
  await db.insert(auditLog).values([
    { actorId: "e-folake", actorName: "Folake Adebayo", area: "users", action: "Changed a role", detail: "Made Amaka Eze an HR admin", at: "2026-12-30T11:05" },
    { actorId: "e-amaka", actorName: "Amaka Eze", area: "settings", action: "Edited a letter template", detail: "Bank letter, version 3", at: "2026-12-29T14:18" },
    { actorId: "e-amaka", actorName: "Amaka Eze", area: "imports", action: "Imported staff from Excel", detail: "4 January hires added from jan-hires.xlsx", at: "2026-12-31T15:40" },
    { actorId: "e-amaka", actorName: "Amaka Eze", area: "settings", action: "Changed an approval route", detail: "Record update: bank details: reminder 2 → 1 working day", at: "2027-01-05T09:12" },
    { actorId: "e-folake", actorName: "Folake Adebayo", area: "microsoft365", action: "Connected Teams", detail: "Approval cards and celebration posts on", at: "2026-12-28T10:00" },
  ]);

  const staff = PEOPLE.filter((p) => p[5] !== "head_hr" && p[6] < "2027-01-01").map((p) => p[0]);
  const reqRows: (typeof requests.$inferInsert)[] = [];
  const evRows: (typeof requestEvents.$inferInsert)[] = [];

  // 1. History: ~110 closed requests over 8 weeks, getting faster after the system went live.
  for (let i = 0; i < 110; i++) {
    const r = ROUTES[Math.floor(rand() * rand() * ROUTES.length * 1.4) % ROUTES.length];
    const createdAt = randomWorkStamp(58, 2);
    const age = (parse(NOW).getTime() - parse(createdAt).getTime()) / 864e5;
    const days = Math.max(0.3, (age > 30 ? 4.2 : age > 14 ? 2.6 : 1.5) + (rand() - 0.5) * 1.8);
    const resolvedAt = addWorkingHours(createdAt, days * 9);
    if (resolvedAt > NOW) continue;
    const requesterId = pick(staff);
    const id = `HR-${createdAt.slice(0, 4)}-${String(900 + i).padStart(4, "0")}`;
    const rejected = rand() < 0.07;
    const title = TITLE[r.type]();
    const n = daysOf(title);
    // History leave sits in November and December so January shows only the planned clashes.
    let start = addDays(createdAt, r.type === "Sick leave" ? -1 : 4).slice(0, 10);
    if (start >= "2026-12-22") start = addDays(start + "T09:00", -24).slice(0, 10);
    const det = n ? leaveSpan(start, n) : {};
    reqRows.push({ id, type: r.type, title, requesterId, stage: rejected ? "rejected" : "done", createdAt, stageSince: resolvedAt, resolvedAt, details: JSON.stringify(det) });
    evRows.push(
      { requestId: id, actor: nameOf(requesterId), kind: "submitted", message: "Submitted the request", at: createdAt },
      { requestId: id, actor: "Amaka Eze", kind: rejected ? "rejected" : "approved", message: rejected ? "Rejected the request" : "Approved", at: resolvedAt },
    );
  }

  // 2. Open requests that match the design, plus a realistic spread.
  type O = [id: string, type: string, requester: string, stage: "submitted" | "manager" | "hr" | "payroll", sinceHoursAgo: number, flags?: { escalated?: boolean; reminded?: boolean; missing?: boolean; title?: string; details?: object }];
  const OPENS: O[] = [
    ["HR-2027-0142", "Bank letter", "e-chidinma", "hr", 27, { escalated: true, reminded: true, details: { "Addressed to": "Zenith Bank, Ikeja branch", Purpose: "Mortgage application", "Include salary": "Yes, gross monthly", "Needed by": "Fri 8 Jan" } }],
    ["HR-2027-0139", "Record update: bank details", "e-ifeanyi", "hr", 20, { escalated: true, reminded: true, details: { "New bank": "GTBank", "Proof attached": "Yes" } }],
    ["HR-2027-0151", "Annual leave", "e-tunde", "hr", 19, { reminded: true, title: "Annual leave, 5 days", details: { Cover: "David Okon" } }],
    ["HR-2027-0155", "Embassy letter", "e-zainab", "hr", 9, { details: { Embassy: "UK Visa Application Centre", "Travel dates": "Feb 2027" } }],
    ["HR-2027-0157", "ID card replacement", "e-segun", "hr", 6, { missing: true, details: { Reason: "Lost", "Police report": "Missing" } }],
    ["HR-2027-0158", "Payslip query", "e-ngozi", "hr", 2, { details: { Month: "December 2026", Issue: "Overtime not paid" } }],
    ["HR-2027-0160", "Annual leave", "e-femi", "manager", 16, { title: "Annual leave, 3 days" }],
    ["HR-2027-0161", "Sick leave", "e-halima", "manager", 7, { title: "Sick leave, 2 days", missing: true }],
    ["HR-2027-0162", "Annual leave", "e-kemi", "manager", 25, { reminded: true, title: "Annual leave, 10 days" }],
    ["HR-2027-0163", "Employment letter", "e-grace", "hr", 12, {}],
    ["HR-2027-0164", "Payslip query", "e-uche", "payroll", 5, {}],
    ["HR-2027-0165", "Bank letter", "e-david", "hr", 3, {}],
    ["HR-2027-0166", "Annual leave", "e-sani", "manager", 4, { title: "Annual leave, 2 days" }],
    ["HR-2027-0167", "Record update: bank details", "e-ada", "hr", 1, { missing: true }],
    ["HR-2027-0168", "Embassy letter", "e-tobi", "submitted", 0.5, {}],
    ["HR-2027-0169", "Annual leave", "e-yemi", "submitted", 0.5, { title: "Annual leave, 5 days" }],
    ["HR-2027-0170", "ID card replacement", "e-bola", "hr", 15, {}],
    ["HR-2027-0171", "Annual leave", "e-ifeanyi", "manager", 10, { title: "Annual leave, 2 days" }],
  ];
  // 15 more routine open items to make the queue feel real.
  for (let i = 0; i < 15; i++) {
    const r = pick(ROUTES);
    const requesterId = pick(staff);
    OPENS.push([`HR-2027-0${172 + i}`, r.type, requesterId, r.steps[0] as "manager" | "hr", Math.round(rand() * 8 * 10) / 10 + 0.5, {}]);
  }
  for (const [id, type, requesterId, stage, ago, f = {}] of OPENS) {
    const stageSince = ago < 1 ? NOW : back(NOW, ago);
    const createdAt = stage === "manager" || stage === "submitted" ? stageSince : back(stageSince, stage === "payroll" ? 6 : 3);
    const assigneeId = stage === "manager" ? managerOf(requesterId) : stage === "payroll" ? "e-musa" : stage === "hr" ? "e-amaka" : null;
    reqRows.push({
      id, type, title: (TITLE_CACHE[id] = f.title ?? TITLE[type]()), requesterId, stage, assigneeId, createdAt, stageSince,
      escalated: !!f.escalated, remindedAt: f.reminded ? back(NOW, 3) : null, missingDocs: !!f.missing,
      details: JSON.stringify({ ...(daysOf(f.title ?? TITLE_CACHE[id] ?? "") ? leaveSpan(LEAVE_FROM[id] ?? addDays(NOW, 3 + Math.floor(rand() * 12)).slice(0, 10), daysOf(f.title ?? TITLE_CACHE[id] ?? "")) : {}), ...(f.details ?? {}) }),
    });
    evRows.push({ requestId: id, actor: nameOf(requesterId), kind: "submitted", message: f.missing ? "Submitted the request (a document is missing)" : "Submitted the request", at: createdAt });
    if (stage === "hr" && type.includes("leave")) evRows.push({ requestId: id, actor: nameOf(managerOf(requesterId)), kind: "approved", message: "Approved as line manager", at: stageSince });
    if (stage !== "submitted") evRows.push({ requestId: id, actor: "System", kind: "routed", message: `Routed to ${nameOf(assigneeId ?? "e-amaka")}${type.includes("letter") ? " (letters skip the manager step)" : ""}`, at: stageSince });
    if (f.reminded) evRows.push({ requestId: id, actor: "System", kind: "reminded", message: `Reminded ${nameOf(assigneeId ?? "e-amaka")} by email and Teams`, at: back(NOW, 3) });
    if (f.escalated) evRows.push({ requestId: id, actor: "System", kind: "escalated", message: "Escalated to Folake Adebayo, Head of HR", at: NOW.slice(0, 11) + "08:00" });
  }
  for (let i = 0; i < reqRows.length; i += 50) await db.insert(requests).values(reqRows.slice(i, i + 50));
  for (let i = 0; i < evRows.length; i += 100) await db.insert(requestEvents).values(evRows.slice(i, i + 100));

  await db.insert(automationLog).values([
    { rule: "remind", message: "reminded Kemi Oduya's manager Blessing Udo about HR-2027-0162 — waiting 3 working days", requestId: "HR-2027-0162", at: "2027-01-06T08:00" },
    { rule: "onboarding", message: "sent Funmi Ade's day-3 checklist and booked her HR induction for Fri 8 Jan", at: "2027-01-06T08:00" },
    { rule: "remind", message: "reminded Amaka Eze about HR-2027-0151 (Annual leave, 5 days) — waiting 2 working days", requestId: "HR-2027-0151", at: "2027-01-06T08:00" },
    { rule: "escalate", message: "escalated HR-2027-0139 to Folake Adebayo, Head of HR, after 2 working days with Amaka Eze", requestId: "HR-2027-0139", at: "2027-01-07T08:00" },
    { rule: "escalate", message: "escalated HR-2027-0142 to Folake Adebayo, Head of HR, after 3 working days with Amaka Eze", requestId: "HR-2027-0142", at: "2027-01-07T08:00" },
  ]);

  // Approved January leave so the calendar is busy.
  const APPROVED: [string, string, string, number][] = [["HR-2027-0130", "e-david", "2027-01-11", 5], ["HR-2027-0131", "e-grace", "2027-01-13", 2], ["HR-2027-0132", "e-uche", "2027-01-14", 2], ["HR-2027-0133", "e-kemi", "2027-01-08", 1], ["HR-2027-0134", "e-segun", "2027-01-19", 3]];
  for (const [id, who, from, n] of APPROVED) {
    const createdAt = "2027-01-04T10:00";
    await db.insert(requests).values({ id, type: "Annual leave", title: `Annual leave, ${n} day${n === 1 ? "" : "s"}`, requesterId: who, stage: "done", createdAt, stageSince: "2027-01-05T15:00", resolvedAt: "2027-01-05T15:00", details: JSON.stringify(leaveSpan(from, n)) });
    await db.insert(requestEvents).values([
      { requestId: id, actor: nameOf(who), kind: "submitted", message: "Submitted the request", at: createdAt },
      { requestId: id, actor: nameOf(managerOf(who)), kind: "approved", message: "Approved as line manager", at: "2027-01-05T09:30" },
      { requestId: id, actor: "Amaka Eze", kind: "approved", message: "Approved", at: "2027-01-05T15:00" },
    ]);
  }

  // Onboarding checklists for the four new hires.
  const STUCK = new Set(["e-funmi|Order ID card", "e-bola|Pension and HMO enrolment", "e-funmi|Assign a buddy"]);
  for (const hire of ["e-bola", "e-funmi", "e-kelechi", "e-yusuf"]) {
    const start = PEOPLE.find((p) => p[0] === hire)![6];
    await db.insert(onboardingTasks).values(TEMPLATE.map(([title, owner, off]) => {
      const due = addDays(start + "T09:00", off).slice(0, 10);
      const done = due < NOW.slice(0, 10) && !STUCK.has(`${hire}|${title}`);
      return { hireId: hire, title, owner, dueDate: due, doneAt: done ? due + "T12:00" : null };
    }));
  }

  // Staff files: most complete, new hires and a few others still missing papers.
  const KINDS = ["id", "certificate", "guarantor", "nysc", "photo", "bank"];
  const GAPS: Record<string, Record<string, "missing" | "received">> = {
    "e-chidinma": { guarantor: "received" }, "e-ifeanyi": { nysc: "missing" }, "e-halima": { guarantor: "missing" }, "e-femi": { bank: "received" },
    "e-bola": { guarantor: "missing", photo: "missing" }, "e-funmi": { certificate: "received", guarantor: "missing", nysc: "missing" },
    "e-kelechi": { id: "received", certificate: "missing", guarantor: "missing", nysc: "missing", photo: "missing", bank: "missing" },
    "e-yusuf": { id: "missing", certificate: "missing", guarantor: "missing", nysc: "missing", photo: "missing", bank: "missing" },
  };
  await db.insert(staffDocuments).values(PEOPLE.flatMap(([id]) => KINDS.map((kind) => {
    const st = GAPS[id]?.[kind] ?? "verified";
    return { employeeId: id, kind, status: st, fileName: st === "missing" ? null : `${kind}-${id.slice(2)}.pdf`, updatedAt: st === "missing" ? null : "2027-01-05T10:00" };
  })));

  await seedCulture(NOW, rand);

  // Backfill the bells and the outbox so the demo opens with real history.
  for (const r of reqRows) {
    if (r.stage === "done" && r.resolvedAt && r.resolvedAt >= "2026-12-28") await notifyRequest("done", r.id!, r.resolvedAt);
    if (["hr", "payroll", "manager"].includes(r.stage!)) {
      await notifyRequest("routed", r.id!, r.stageSince!);
      if (r.remindedAt) await notifyRequest("reminded", r.id!, r.remindedAt, { waited: 18 });
      if (r.escalated) await notifyRequest("escalated", r.id!, NOW.slice(0, 11) + "08:00", { waited: 27 });
    }
  }
  await db.update(notifications).set({ read: true }).where(lt(notifications.at, "2027-01-07"));
  const fired = await runAutomations(NOW);
  return { requests: reqRows.length, staff: PEOPLE.length, fired, now: NOW };
}

function back(from: string, hours: number) {
  // Walk back the given number of working hours.
  const d = parse(from);
  let left = hours * 60;
  while (left > 0) {
    d.setUTCMinutes(d.getUTCMinutes() - 30);
    const h = d.getUTCHours() + d.getUTCMinutes() / 60;
    if (isWorkingDay(d) && h >= 8 && h < 17) left -= 30;
  }
  return stamp(d);
}

