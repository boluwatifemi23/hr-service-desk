/* Turns every event into in-app notifications plus the email and Teams messages
   the system would send. In the demo the messages go to an outbox you can read. */
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { waitingLabel } from "./time";
import { getEscalateTo, getSetting } from "./settings";

const { notifications, outbox, requests, employees } = schema;
type Emp = typeof employees.$inferSelect;
type Req = typeof requests.$inferSelect;

export type EventKind = "received" | "routed" | "reminded" | "escalated" | "approved" | "done" | "rejected" | "docs";

const isHR = (e?: Emp) => e?.role === "hr_admin" || e?.role === "head_hr";
/** Where a click should take this person: HR to the console, everyone else to the portal. */
function linkFor(to: Emp | undefined, r: Req, purpose: "act" | "track") {
  if (isHR(to)) return `/approvals?id=${r.id}`;
  if (purpose === "act" && to?.role === "manager") return `/ess/team`;
  return `/ess/requests/${r.id}`;
}
const first = (e?: Emp) => e?.name.split(" ")[0] ?? "there";
const mailbox = (e: Emp) => `${e.name} <${e.email}>`;

function facts(r: Req, requester?: Emp) {
  const d = JSON.parse(r.details || "{}") as Record<string, string>;
  return [["Reference", r.id], ["Request", r.title], ...(requester ? [["From", requester.name]] : []), ...Object.entries(d).slice(0, 4)];
}

export async function push(n: { to: Emp; kind: string; title: string; body: string; link: string; requestId?: string; at: string }) {
  await db.insert(notifications).values({ recipientId: n.to.id, kind: n.kind, title: n.title, body: n.body, link: n.link, requestId: n.requestId, at: n.at });
}
export async function mail(m: { to: Emp; subject: string; body: string; facts?: string[][]; cta?: string; link?: string; requestId?: string; at: string }) {
  if (!(await getSetting("m365")).outlook) return; // Outlook switched off in Settings
  await db.insert(outbox).values({ channel: "email", toId: m.to.id, toLabel: mailbox(m.to), subject: m.subject, body: m.body, facts: JSON.stringify(m.facts ?? []), cta: m.cta, link: m.link, requestId: m.requestId, at: m.at });
}
export async function teams(m: { to?: Emp; channel?: string; subject: string; body: string; facts?: string[][]; cta?: string; link?: string; requestId?: string; at: string }) {
  if (!(await getSetting("m365")).teams) return; // Teams switched off in Settings
  await db.insert(outbox).values({ channel: "teams", toId: m.to?.id ?? null, toLabel: m.to ? m.to.name : m.channel ?? "#general", subject: m.subject, body: m.body, facts: JSON.stringify(m.facts ?? []), cta: m.cta, link: m.link, requestId: m.requestId, at: m.at });
}

export async function notifyRequest(kind: EventKind, requestId: string, at: string, extra: { by?: string; reason?: string; waited?: number; nextName?: string } = {}) {
  const r = await db.select().from(requests).where(eq(requests.id, requestId)).get();
  if (!r) return;
  const people = new Map((await db.select().from(employees).all()).map((e) => [e.id, e]));
  const requester = people.get(r.requesterId);
  const assignee = r.assigneeId ? people.get(r.assigneeId) : undefined;
  const f = facts(r, requester);
  const what = /^[A-Z]{2}/.test(r.title) ? r.title : r.title[0].toLowerCase() + r.title.slice(1);

  switch (kind) {
    case "received":
      if (!requester) return;
      await push({ to: requester, kind, title: "Request received", body: `${r.title} (${r.id}) is in. We'll tell you at every step.`, link: linkFor(requester, r, "track"), requestId: r.id, at });
      await mail({ to: requester, subject: `We've got your request: ${r.title} (${r.id})`, body: `Hi ${first(requester)},\n\nThanks, your request is in and already on its way. You can track it any time in the People portal, and we'll email you when it moves.`, facts: f, cta: "Track your request", link: linkFor(requester, r, "track"), requestId: r.id, at });
      return;

    case "routed":
      if (!assignee) return;
      await push({ to: assignee, kind: "approval", title: `${requester?.name ?? "Someone"} needs your approval`, body: `${r.title} · ${r.id}`, link: linkFor(assignee, r, "act"), requestId: r.id, at });
      await mail({ to: assignee, subject: `Approval needed: ${r.title} for ${requester?.name}`, body: `Hi ${first(assignee)},\n\n${requester?.name} has asked for ${what}. It's waiting on you. If it waits 2 working days we'll send a reminder, and after 3 it goes to the Head of HR.`, facts: f, cta: "Review and approve", link: linkFor(assignee, r, "act"), requestId: r.id, at });
      await teams({ to: assignee, subject: `Approval needed: ${r.title}`, body: `${requester?.name} is waiting on you.`, facts: f, cta: "Approve or reject", link: linkFor(assignee, r, "act"), requestId: r.id, at });
      return;

    case "reminded":
      if (!assignee) return;
      await push({ to: assignee, kind: "reminder", title: `Reminder: ${requester?.name}'s ${what}`, body: `Waiting on you for ${waitingLabel(extra.waited ?? 0)}.`, link: linkFor(assignee, r, "act"), requestId: r.id, at });
      await mail({ to: assignee, subject: `Reminder: ${r.title} has been waiting ${waitingLabel(extra.waited ?? 0)}`, body: `Hi ${first(assignee)},\n\nA quick nudge: ${requester?.name}'s ${what} is still waiting on you. One more working day and it goes to the Head of HR.`, facts: f, cta: "Review now", link: linkFor(assignee, r, "act"), requestId: r.id, at });
      await teams({ to: assignee, subject: `Still waiting: ${r.title}`, body: `${requester?.name}'s request has waited ${waitingLabel(extra.waited ?? 0)}.`, facts: f, cta: "Open request", link: linkFor(assignee, r, "act"), requestId: r.id, at });
      return;

    case "escalated": {
      const head = people.get(await getEscalateTo());
      if (head) {
        await push({ to: head, kind, title: `Escalated: ${r.title}`, body: `${requester?.name}'s request waited ${waitingLabel(extra.waited ?? 0)} with ${assignee?.name ?? "the approver"}.`, link: linkFor(head, r, "act"), requestId: r.id, at });
        await mail({ to: head, subject: `Escalation: ${r.id} waited ${waitingLabel(extra.waited ?? 0)}`, body: `Hi ${first(head)},\n\n${requester?.name}'s ${what} has waited ${waitingLabel(extra.waited ?? 0)} with ${assignee?.name ?? "the approver"}, past the escalation limit. You can approve it yourself or follow up.`, facts: [...f, ["Waiting on", assignee?.name ?? "—"]], cta: "Open escalation", link: linkFor(head, r, "act"), requestId: r.id, at });
      }
      if (requester) await push({ to: requester, kind, title: "We've moved your request up", body: `${r.title} took longer than it should, so it's now with the Head of HR.`, link: linkFor(requester, r, "track"), requestId: r.id, at });
      return;
    }

    case "approved":
      if (!requester) return;
      await push({ to: requester, kind, title: `${extra.by ?? "Your approver"} approved it`, body: `${r.title} is now with ${extra.nextName ?? "the next approver"}.`, link: linkFor(requester, r, "track"), requestId: r.id, at });
      await teams({ to: requester, subject: `Step done: ${r.title}`, body: `${extra.by} approved it. Next: ${extra.nextName}.`, facts: f.slice(0, 2), cta: "Track it", link: linkFor(requester, r, "track"), requestId: r.id, at });
      return;

    case "done": {
      if (!requester) return;
      const letter = r.type.toLowerCase().includes("letter");
      await push({ to: requester, kind, title: letter ? "Your letter is ready" : "Approved", body: letter ? `${r.title} was emailed to you as a PDF.` : `${r.title} is approved${r.type.includes("leave") ? " and your balance is updated" : ""}.`, link: linkFor(requester, r, "track"), requestId: r.id, at });
      await mail({ to: requester, subject: letter ? `Your ${r.type.toLowerCase()} is attached (${r.id})` : `Approved: ${r.title} (${r.id})`, body: letter ? `Hi ${first(requester)},\n\nYour ${what} is ready. It's attached as a signed PDF, and you can download it again from the People portal.` : `Hi ${first(requester)},\n\nGood news: ${what} is fully approved.${r.type.includes("leave") ? " Your leave balance has been updated and your team calendar shows the days." : ""}`, facts: letter ? [...f.slice(0, 2), ["Attachment", `${r.id}-${r.type.replace(/\W+/g, "-")}.pdf`]] : f, cta: "View in the portal", link: linkFor(requester, r, "track"), requestId: r.id, at });
      return;
    }

    case "rejected":
      if (!requester) return;
      await push({ to: requester, kind, title: "Not approved", body: extra.reason ?? r.title, link: linkFor(requester, r, "track"), requestId: r.id, at });
      await mail({ to: requester, subject: `Update on ${r.title} (${r.id})`, body: `Hi ${first(requester)},\n\n${extra.by ?? "HR"} couldn't approve this request. Their reason:\n\n“${extra.reason ?? ""}”\n\nYou can send a new request from the portal at any time.`, facts: f.slice(0, 2), cta: "Open the portal", link: linkFor(requester, r, "track"), requestId: r.id, at });
      return;

    case "docs":
      if (!requester) return;
      await push({ to: requester, kind, title: "A document is still needed", body: `Please upload it for ${r.title} so HR can finish.`, link: linkFor(requester, r, "track"), requestId: r.id, at });
      await mail({ to: requester, subject: `One document needed for ${r.id}`, body: `Hi ${first(requester)},\n\nHR can't finish ${what} until we have your document. Upload it from the request page in the portal; it takes a minute.`, facts: f.slice(0, 2), cta: "Upload document", link: linkFor(requester, r, "track"), requestId: r.id, at });
      return;
  }
}

export async function notifyBirthday(personId: string, at: string) {
  const e = await db.select().from(employees).where(eq(employees.id, personId)).get();
  if (!e) return;
  await teams({ channel: "#general", subject: `🎂 Happy birthday, ${first(e)}!`, body: `Today is ${e.name}'s birthday. Drop a wish below and make their day.`, facts: [["Team", e.departmentId.replace("d-", "")], ["Role", e.title]], cta: "Send a wish", link: "/ess", at });
  await push({ to: e, kind: "birthday", title: `Happy birthday, ${first(e)}!`, body: "Everyone at Northwind is celebrating you today.", link: "/ess", at });
}

export const DOC_LABEL: Record<string, string> = { id: "Government ID", certificate: "Degree certificate", guarantor: "Guarantor form", nysc: "NYSC certificate", photo: "Passport photo", bank: "Bank details form" };
const OWNER_CHANNEL: Record<string, string> = { it: "#it-helpdesk", facilities: "#facilities" };

export async function notifyOnboardingOverdue(task: { title: string; owner: string; dueDate: string }, hireId: string, at: string) {
  const people = new Map((await db.select().from(employees).all()).map((e) => [e.id, e]));
  const hire = people.get(hireId);
  if (!hire) return "";
  const facts = [["New hire", hire.name], ["Task", task.title], ["Was due", task.dueDate]];
  if (task.owner === "it" || task.owner === "facilities") {
    await teams({ channel: OWNER_CHANNEL[task.owner], subject: `Overdue for ${first(hire)}: ${task.title}`, body: `${hire.name} (${hire.title}) is waiting on this.`, facts, cta: "Mark as done", link: "/onboarding", at });
    return `the ${task.owner === "it" ? "IT" : "Facilities"} team in Teams ${OWNER_CHANNEL[task.owner]}`;
  }
  const owner = task.owner === "manager" ? people.get(hire.managerId ?? "") : people.get("e-amaka");
  if (!owner) return "";
  const link = isHR(owner) ? "/onboarding" : "/ess/team";
  await push({ to: owner, kind: "reminder", title: `Overdue: ${task.title}`, body: `For ${hire.name}, who started ${hire.startDate}.`, link, at });
  await mail({ to: owner, subject: `Overdue onboarding task for ${hire.name}: ${task.title}`, body: `Hi ${first(owner)},\n\n"${task.title}" for ${hire.name} was due on ${task.dueDate} and isn't ticked off yet. A smooth first month starts here.`, facts, cta: "Open the checklist", link, at });
  return owner.name;
}

export async function notifyDocsReminder(employeeId: string, kinds: string[], at: string) {
  const e = await db.select().from(employees).where(eq(employees.id, employeeId)).get();
  if (!e) return;
  const list = kinds.map((k) => DOC_LABEL[k] ?? k);
  await push({ to: e, kind: "docs", title: `${list.length} document${list.length === 1 ? "" : "s"} still needed`, body: list.join(", "), link: "/ess/profile", at });
  await mail({ to: e, subject: `Please upload: ${list.join(", ")}`, body: `Hi ${first(e)},\n\nYour staff file is almost complete. Please upload the documents below from your profile in the People portal. It takes a minute from your phone.`, facts: list.map((l) => [l, "Missing"]), cta: "Upload now", link: "/ess/profile", at });
}

export async function notifyDocUploaded(employeeId: string, kind: string, at: string) {
  const people = new Map((await db.select().from(employees).all()).map((x) => [x.id, x]));
  const e = people.get(employeeId);
  const hr = people.get("e-amaka");
  if (!e || !hr) return;
  await push({ to: hr, kind: "received", title: `${e.name} uploaded a ${DOC_LABEL[kind]?.toLowerCase() ?? kind}`, body: "Check it and mark it verified.", link: `/documents?q=${encodeURIComponent(e.name)}`, at });
}
