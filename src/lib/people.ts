/* Adding staff: one place used by Invite user, Excel import and the seed. */
import { db, schema } from "@/db";
import { mail, push, teams } from "./notify";
import { addDays } from "./time";

export const TEMPLATE: [string, "hr" | "it" | "facilities" | "manager", number][] = [
  ["Send offer pack and contract", "hr", -10], ["Create email and Microsoft 365 account", "it", -3], ["Prepare laptop", "it", -2],
  ["Order ID card", "facilities", -2], ["Set up desk and access card", "facilities", -1], ["Welcome lunch with the team", "manager", 0],
  ["HR induction", "hr", 1], ["Assign a buddy", "manager", 1], ["Pension and HMO enrolment", "hr", 5], ["30-day check-in", "manager", 30],
];
export const DOC_KINDS = ["id", "certificate", "guarantor", "nysc", "photo", "bank"];

export type NewPerson = { name: string; email: string; title: string; departmentId: string; managerId: string | null; role: "staff" | "manager" | "hr_admin"; startDate: string; birthday: string };

export function slugId(name: string, taken: Set<string>) {
  const base = "e-" + name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
  let id = base, n = 2;
  while (taken.has(id)) id = `${base}-${n++}`;
  return id;
}

/** Creates the person, their onboarding checklist and document list, and tells everyone who needs to know. */
export async function addPerson(p: NewPerson, now: string) {
  const all = await db.select().from(schema.employees).all();
  const id = slugId(p.name, new Set(all.map((e) => e.id)));
  const e = (await db.insert(schema.employees).values({ id, name: p.name, email: p.email.toLowerCase(), title: p.title, departmentId: p.departmentId, managerId: p.managerId, role: p.role, startDate: p.startDate, birthday: p.birthday, onboardingPct: 0 }).returning().get())!;
  await db.insert(schema.staffDocuments).values(DOC_KINDS.map((kind) => ({ employeeId: id, kind, status: "missing" as const })));
  if (p.startDate >= addDays(now, -30).slice(0, 10)) {
    await db.insert(schema.onboardingTasks).values(TEMPLATE.map(([title, owner, off]) => ({ hireId: id, title, owner, dueDate: addDays(p.startDate + "T09:00", off).slice(0, 10) })));
    await teams({ channel: "#it-helpdesk", subject: `New starter on ${p.startDate}: ${p.name}`, body: `Please set up a Microsoft 365 account and laptop for ${p.name} (${p.title}).`, facts: [["Start date", p.startDate], ["Email to create", p.email]], cta: "Open the checklist", link: "/onboarding", at: now });
    const mgr = all.find((x) => x.id === p.managerId);
    if (mgr) await push({ to: mgr, kind: "received", title: `${p.name} joins your team on ${p.startDate}`, body: "Their onboarding checklist is ready, with your tasks on it.", link: mgr.role === "manager" ? "/ess/team" : "/onboarding", at: now });
  }
  await mail({ to: e, subject: "Welcome to Northwind: set up your People portal", body: `Hi ${p.name.split(" ")[0]},\n\nWelcome aboard! Your People portal is where you'll ask for leave, letters and anything else from HR. Please sign in and upload your documents before your first day.`, facts: [["Start date", p.startDate], ["Your role", p.title]], cta: "Open the People portal", link: "/ess", at: now });
  return e;
}
