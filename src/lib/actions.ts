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
  const missing = Object.entries(input.details).filter(([k, val]) => !String(val).trim() && !k.endsWith("(optional)") && !k.startsWith("_"));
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

/** Tick or untick an onboarding task. HR can tick any; a manager only their own new hire's manager tasks. */
export async function toggleTask(id: number) {
  const v = await getViewer();
  const t = await db.select().from(schema.onboardingTasks).where(eq(schema.onboardingTasks.id, id)).get();
  if (!t) return { ok: false };
  const hire = await db.select().from(schema.employees).where(eq(schema.employees.id, t.hireId)).get();
  const allowed = v.role === "hr_admin" || v.role === "head_hr" || (v.role === "manager" && t.owner === "manager" && hire?.managerId === v.id);
  if (!allowed) return { ok: false };
  const now = await getNow();
  await db.update(schema.onboardingTasks).set({ doneAt: t.doneAt ? null : now }).where(eq(schema.onboardingTasks.id, id));
  if (!t.doneAt) await db.insert(automationLog).values({ rule: "onboarding", message: `recorded "${t.title}" for ${hire?.name} as done by ${v.name}`, at: now });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function sendDocReminder(employeeId: string) {
  const v = await getViewer();
  if (v.role !== "hr_admin" && v.role !== "head_hr") return { ok: false };
  const now = await getNow();
  const missing = await db.select().from(schema.staffDocuments).where(eq(schema.staffDocuments.employeeId, employeeId)).all();
  const kinds = missing.filter((d) => d.status === "missing").map((d) => d.kind);
  if (!kinds.length) return { ok: false };
  await db.update(schema.staffDocuments).set({ remindedAt: now }).where(eq(schema.staffDocuments.employeeId, employeeId));
  const { notifyDocsReminder, DOC_LABEL } = await import("./notify");
  await notifyDocsReminder(employeeId, kinds, now);
  const e = await db.select().from(schema.employees).where(eq(schema.employees.id, employeeId)).get();
  await db.insert(automationLog).values({ rule: "docs", message: `emailed ${e?.name} a reminder to upload: ${kinds.map((k) => DOC_LABEL[k]).join(", ")}`, at: now });
  revalidatePath("/", "layout");
  return { ok: true, count: kinds.length };
}

export async function setDocStatus(docId: number, status: "missing" | "received" | "verified") {
  const v = await getViewer();
  if (v.role !== "hr_admin" && v.role !== "head_hr") return { ok: false };
  const now = await getNow();
  await db.update(schema.staffDocuments).set({ status, updatedAt: now }).where(eq(schema.staffDocuments.id, docId));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Employee uploads a document from the portal (demo: the file is not stored). */
export async function uploadDoc(kind: string, fileName: string) {
  const v = await getViewer();
  const now = await getNow();
  const doc = (await db.select().from(schema.staffDocuments).where(eq(schema.staffDocuments.employeeId, v.id)).all()).find((d) => d.kind === kind);
  if (!doc || doc.status === "verified") return { ok: false };
  await db.update(schema.staffDocuments).set({ status: "received", fileName: fileName.slice(0, 80) || `${kind}.pdf`, updatedAt: now }).where(eq(schema.staffDocuments.id, doc.id));
  const { notifyDocUploaded, DOC_LABEL } = await import("./notify");
  await notifyDocUploaded(v.id, kind, now);
  await db.insert(automationLog).values({ rule: "docs", message: `received ${v.name}'s ${DOC_LABEL[kind]?.toLowerCase()} and asked HR to verify it`, at: now });
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- People & Culture ---------- */
const isHRv = (r: string) => r === "hr_admin" || r === "head_hr";

export async function createEvent(input: { title: string; kind: "wellness" | "fun" | "learning" | "townhall" | "celebration"; date: string; time: string; location: string; description: string }) {
  const v = await getViewer();
  if (!isHRv(v.role)) return { ok: false, error: "Only HR can add events." };
  if (!input.title.trim() || !input.date || !input.time || !input.location.trim()) return { ok: false, error: "Add a title, date, time and place." };
  await db.insert(schema.events).values({ ...input, title: input.title.trim(), location: input.location.trim(), description: input.description.trim() });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function sendAnnouncement(input: { title: string; body: string; audience: string[]; channels: string[]; sendAt?: string }) {
  const v = await getViewer();
  if (!isHRv(v.role)) return { ok: false, error: "Only HR can send announcements." };
  if (!input.title.trim() || !input.body.trim()) return { ok: false, error: "Add a title and a message." };
  if (!input.audience.length || !input.channels.length) return { ok: false, error: "Pick who it goes to and at least one channel." };
  const now = await getNow();
  const sendAt = input.sendAt && input.sendAt > now ? input.sendAt : now;
  const a = await db.insert(schema.announcements).values({ title: input.title.trim(), body: input.body.trim(), audience: JSON.stringify(input.audience), channels: JSON.stringify(input.channels), sendAt, createdBy: v.id }).returning().get();
  const { deliverAnnouncement } = await import("./culture");
  let reach = 0;
  if (sendAt === now) {
    reach = await deliverAnnouncement(a.id, now);
    await db.insert(automationLog).values({ rule: "culture", message: `sent "${a.title}" from ${v.name} to ${reach} people`, at: now });
  }
  revalidatePath("/", "layout");
  return { ok: true, scheduled: sendAt !== now, reach };
}

export async function giveShoutout(input: { toId: string; value: string; message: string }) {
  const v = await getViewer();
  if (input.toId === v.id) return { ok: false, error: "Pick a colleague, not yourself." };
  if (input.message.trim().length < 10) return { ok: false, error: "Say a little more about what they did." };
  const to = await db.select().from(schema.employees).where(eq(schema.employees.id, input.toId)).get();
  if (!to) return { ok: false, error: "Pick a colleague." };
  const now = await getNow();
  await db.insert(schema.shoutouts).values({ fromId: v.id, toId: to.id, value: input.value, message: input.message.trim(), at: now });
  const { push, teams } = await import("./notify");
  await push({ to, kind: "birthday", title: `${v.name} gave you a shout-out 🎉`, body: `${input.value}: ${input.message.trim()}`, link: "/ess/culture", at: now });
  await teams({ channel: "#shout-outs", subject: `🎉 ${v.name.split(" ")[0]} → ${to.name.split(" ")[0]}: ${input.value}`, body: input.message.trim(), cta: "Clap", link: "/ess/culture", at: now });
  await db.insert(automationLog).values({ rule: "culture", message: `posted ${v.name}'s shout-out for ${to.name} in Teams #shout-outs and told ${to.name.split(" ")[0]}`, at: now });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function clap(id: number) {
  const s = await db.select().from(schema.shoutouts).where(eq(schema.shoutouts.id, id)).get();
  if (s) await db.update(schema.shoutouts).set({ claps: s.claps + 1 }).where(eq(schema.shoutouts.id, id));
  revalidatePath("/", "layout");
}

export async function featureShoutout(id: number) {
  const v = await getViewer();
  if (!isHRv(v.role)) return;
  await db.update(schema.shoutouts).set({ featured: false });
  await db.update(schema.shoutouts).set({ featured: true }).where(eq(schema.shoutouts.id, id));
  revalidatePath("/", "layout");
}

export async function createSurvey(input: { title: string; questions: string[]; closeAt: string }) {
  const v = await getViewer();
  if (!isHRv(v.role)) return { ok: false, error: "Only HR can start a survey." };
  const qs = input.questions.map((q) => q.trim()).filter(Boolean);
  if (!input.title.trim() || qs.length < 3 || qs.length > 5) return { ok: false, error: "Give it a title and 3 to 5 questions." };
  const now = await getNow();
  if (!input.closeAt || input.closeAt <= now) return { ok: false, error: "Pick a closing date after today." };
  await db.update(schema.surveys).set({ status: "closed" }).where(eq(schema.surveys.status, "open"));
  const s = await db.insert(schema.surveys).values({ title: input.title.trim(), questions: JSON.stringify(qs.map((text, i) => ({ id: `q${i + 1}`, text }))), openAt: now, closeAt: input.closeAt, status: "open" }).returning().get();
  const { push, teams } = await import("./notify");
  for (const e of await db.select().from(schema.employees).all()) await push({ to: e, kind: "received", title: `${s.title}: 1 minute, anonymous`, body: "Tell us how things are going.", link: `/ess/pulse/${s.id}`, at: now });
  await teams({ channel: "#general", subject: `📊 ${s.title} is open`, body: `${qs.length} quick questions, fully anonymous. Closes ${input.closeAt.slice(0, 10)}.`, cta: "Take the survey", link: `/ess/pulse/${s.id}`, at: now });
  await db.insert(automationLog).values({ rule: "culture", message: `opened "${s.title}" and invited everyone by Teams and in-app`, at: now });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function submitSurvey(surveyId: number, answers: Record<string, number>, comment: string) {
  const v = await getViewer();
  const s = await db.select().from(schema.surveys).where(eq(schema.surveys.id, surveyId)).get();
  if (!s || s.status !== "open") return { ok: false, error: "This survey is closed." };
  const { hasAnswered } = await import("./culture");
  if (await hasAnswered(surveyId, v.id)) return { ok: false, error: "You've already answered. Thank you!" };
  const qs = JSON.parse(s.questions) as { id: string }[];
  if (qs.some((q) => !(answers[q.id] >= 1 && answers[q.id] <= 5))) return { ok: false, error: "Answer every question." };
  // Answers are stored with the department only, never the person.
  await db.insert(schema.surveyResponses).values({ surveyId, departmentId: v.departmentId, answers: JSON.stringify(answers), comment: comment.trim() || null });
  await db.insert(schema.surveyParticipation).values({ surveyId, employeeId: v.id });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function scheduleInterview(input: { candidate: string; email: string; role: string; panel: string[]; date: string; time: string; minutes: number; location: string }) {
  const v = await getViewer();
  if (!isHRv(v.role)) return { ok: false, error: "Only HR can schedule interviews." };
  if (!input.candidate.trim() || !/^\S+@\S+\.\S+$/.test(input.email) || !input.role.trim() || !input.panel.length || !input.date || !input.time) return { ok: false, error: "Fill in the candidate, a valid email, the role, the panel, date and time." };
  const now = await getNow();
  if (input.date < now.slice(0, 10)) return { ok: false, error: "Pick a date from today on." };
  const location = input.location === "Teams meeting" ? "Teams meeting" : input.location;
  const iv = await db.insert(schema.interviews).values({ ...input, candidate: input.candidate.trim(), role: input.role.trim(), location, panel: JSON.stringify(input.panel), status: "scheduled", createdAt: now }).returning().get();
  const panel = await db.select().from(schema.employees).all();
  const names = input.panel.map((id) => panel.find((p) => p.id === id)!).filter(Boolean);
  const when = `${input.date}, ${input.time} (${input.minutes} min)`;
  const { push, mail } = await import("./notify");
  for (const p of names) {
    await push({ to: p, kind: "approval", title: `Interview invite: ${iv.candidate}`, body: `${iv.role} · ${input.date} ${input.time}`, link: isHRv(p.role) ? "/culture/interviews" : "/ess/culture", at: now });
    await mail({ to: p, subject: `Invitation: ${iv.role} interview with ${iv.candidate}`, body: `Hi ${p.name.split(" ")[0]},\n\nYou're on the interview panel. Accept the Outlook invite to block your calendar. The CV and scorecard are attached.`, facts: [["When", when], ["Where", location], ["Panel", names.map((x) => x.name).join(", ")]], cta: "Accept", at: now });
  }
  await db.insert(schema.outbox).values({ channel: "email", toId: null, toLabel: `${iv.candidate} <${iv.email}>`, subject: `Interview invitation: ${iv.role} at Northwind`, body: `Dear ${iv.candidate.split(" ")[0]},\n\nThank you for applying. We'd like to invite you to an interview for the ${iv.role} role. Please accept the calendar invite or reply to choose another time.`, facts: JSON.stringify([["When", when], ["Where", location === "Teams meeting" ? "Microsoft Teams (link in the invite)" : `${location}, 14 Admiralty Way, Lekki`], ["You'll meet", names.map((x) => x.name).join(", ")]]), cta: "Accept invite", at: now });
  await db.insert(automationLog).values({ rule: "culture", message: `sent Outlook invites for ${iv.candidate}'s ${iv.role} interview to the candidate and ${names.length} panel members`, at: now });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setInterviewStatus(id: number, status: "done" | "cancelled") {
  const v = await getViewer();
  if (!isHRv(v.role)) return;
  await db.update(schema.interviews).set({ status }).where(eq(schema.interviews.id, id));
  revalidatePath("/", "layout");
}
