/* People & Culture: events, announcements, shout-outs, pulse surveys and interviews. */
import { and, desc, eq, isNull, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import { mail, push, teams } from "./notify";
import { nextWorkingDay, shortDate } from "./time";

const { events, announcements, shoutouts, surveys, surveyParticipation, surveyResponses, interviews, employees, departments, outbox, automationLog } = schema;

export const VALUES = ["Teamwork", "Customer first", "Ownership", "Going the extra mile", "Learning"] as const;
export const QUESTIONS = [
  { id: "q1", text: "I feel valued for the work I do" },
  { id: "q2", text: "I know what's expected of me this month" },
  { id: "q3", text: "My manager supports me when I need it" },
  { id: "q4", text: "I have the tools I need to do my job well" },
  { id: "q5", text: "I would recommend Northwind as a place to work" },
];
/** Department results only show with at least this many answers, so nobody can be identified. */
export const MIN_GROUP = 3;

const log = (rule: string, message: string, at: string) => db.insert(automationLog).values({ rule, message, at });
const people = async () => new Map((await db.select().from(employees).all()).map((e) => [e.id, e]));
const deptNames = async () => new Map((await db.select().from(departments).all()).map((d) => [d.id, d.name]));

export async function audienceOf(audience: string[]) {
  const all = await db.select().from(employees).all();
  return audience.includes("all") ? all : all.filter((e) => audience.includes(e.departmentId));
}

/** Sends one announcement: an email to each group mailbox, a Teams post and an in-app note per person. */
export async function deliverAnnouncement(id: number, at: string) {
  const a = await db.select().from(announcements).where(eq(announcements.id, id)).get();
  if (!a || a.sentAt) return 0;
  const aud: string[] = JSON.parse(a.audience);
  const ch: string[] = JSON.parse(a.channels);
  const list = await audienceOf(aud);
  const names = await deptNames();
  const groups = aud.includes("all") ? ["Everyone"] : aud.map((d) => names.get(d) ?? d);
  const label = aud.includes("all") ? `All staff <all@northwind.ng> · ${list.length} people` : `${groups.join(", ")} <${aud.map((d) => d.replace("d-", "")).join(",")}@northwind.ng> · ${list.length} people`;
  if (ch.includes("email")) {
    await db.insert(outbox).values({ channel: "email", toId: null, toLabel: label, subject: a.title, body: `Hi all,\n\n${a.body}\n\nPeople & HR team`, facts: JSON.stringify([["Sent to", groups.join(", ")], ["People", String(list.length)]]), cta: "Open the People portal", link: "/ess/culture", at });
  }
  if (ch.includes("teams")) {
    await teams({ channel: aud.includes("all") ? "#general" : `#${groups[0].toLowerCase().replace(/\W+/g, "-")}`, subject: `📣 ${a.title}`, body: a.body, facts: [["From", "People & HR"]], cta: "Read more", link: "/ess/culture", at });
  }
  if (ch.includes("app")) for (const e of list) await push({ to: e, kind: "received", title: `📣 ${a.title}`, body: a.body.slice(0, 140), link: "/ess/culture", at });
  await db.update(announcements).set({ sentAt: at, reach: list.length }).where(eq(announcements.id, id));
  return list.length;
}

/** Runs with the other automation rules each time the demo clock moves. */
export async function runCultureRules(now: string) {
  let fired = 0;
  const today = now.slice(0, 10);
  const ppl = await people();

  // Scheduled announcements whose time has come.
  for (const a of await db.select().from(announcements).where(and(isNull(announcements.sentAt), lte(announcements.sendAt, now))).all()) {
    const n = await deliverAnnouncement(a.id, now);
    await log("culture", `sent the scheduled announcement "${a.title}" to ${n} people by ${JSON.parse(a.channels).join(", ").replace("app", "in-app")}`, now);
    fired++;
  }

  // Today's events get a Teams post in the morning.
  for (const e of await db.select().from(events).where(and(eq(events.date, today), isNull(events.postedAt))).all()) {
    await teams({ channel: "#general", subject: `Today: ${e.title}`, body: `${e.description} ${e.time} at ${e.location}.`, facts: [["When", `Today, ${e.time}`], ["Where", e.location]], cta: "I'm in", link: "/ess/culture", at: now });
    await db.update(events).set({ postedAt: now }).where(eq(events.id, e.id));
    await log("culture", `posted today's "${e.title}" (${e.time}, ${e.location}) in Teams #general`, now);
    fired++;
  }

  // Interview reminders the working day before.
  const tomorrow = nextWorkingDay(now).slice(0, 10);
  for (const iv of await db.select().from(interviews).where(and(eq(interviews.status, "scheduled"), isNull(interviews.remindedAt))).all()) {
    if (iv.date > tomorrow || iv.date < today) continue;
    const panel = (JSON.parse(iv.panel) as string[]).map((id) => ppl.get(id)).filter(Boolean) as (typeof employees.$inferSelect)[];
    const when = `${iv.date === today ? "Today" : "Tomorrow"}, ${iv.time} (${iv.minutes} min)`;
    for (const p of panel) {
      await push({ to: p, kind: "reminder", title: `Interview ${iv.date === today ? "today" : "tomorrow"}: ${iv.candidate}`, body: `${iv.role} · ${iv.time} · ${iv.location}`, link: p.role === "hr_admin" || p.role === "head_hr" ? "/culture/interviews" : "/ess/culture", at: now });
      await mail({ to: p, subject: `Reminder: interview with ${iv.candidate} ${iv.date === today ? "today" : "tomorrow"} at ${iv.time}`, body: `Hi ${p.name.split(" ")[0]},\n\nYou're on the panel for ${iv.candidate} (${iv.role}). The CV and scorecard are attached to the calendar invite.`, facts: [["When", when], ["Where", iv.location], ["Panel", panel.map((x) => x.name).join(", ")]], cta: "Open the invite", at: now });
    }
    await db.insert(outbox).values({ channel: "email", toId: null, toLabel: `${iv.candidate} <${iv.email}>`, subject: `Your interview with Northwind ${iv.date === today ? "today" : "tomorrow"} at ${iv.time}`, body: `Dear ${iv.candidate.split(" ")[0]},\n\nThis is a friendly reminder of your interview for the ${iv.role} role. We look forward to meeting you.`, facts: JSON.stringify([["When", when], ["Where", iv.location], ["You'll meet", panel.map((x) => x.name).join(", ")]]), cta: "Add to calendar", at: now });
    await db.update(interviews).set({ remindedAt: now }).where(eq(interviews.id, iv.id));
    await log("culture", `reminded ${iv.candidate} and the panel (${panel.map((x) => x.name.split(" ")[0]).join(", ")}) about the ${iv.role} interview ${when.toLowerCase()}`, now);
    fired++;
  }

  // Close surveys at their deadline and send HR the results.
  for (const s of await db.select().from(surveys).where(and(eq(surveys.status, "open"), lte(surveys.closeAt, now))).all()) {
    await db.update(surveys).set({ status: "closed" }).where(eq(surveys.id, s.id));
    const n = (await db.select().from(surveyResponses).where(eq(surveyResponses.surveyId, s.id)).all()).length;
    const hr = ppl.get("e-amaka");
    if (hr) await push({ to: hr, kind: "done", title: `${s.title} closed`, body: `${n} answers. The results are ready.`, link: "/culture/pulse", at: now });
    await log("culture", `closed "${s.title}" with ${n} answers and sent the results to HR`, now);
    fired++;
  }
  return fired;
}

/* ---------- queries ---------- */

export async function getCalendar(month: string) {
  const [evs, emps, ivs] = await Promise.all([db.select().from(events).all(), db.select().from(employees).all(), db.select().from(interviews).where(eq(interviews.status, "scheduled")).all()]);
  const items: { date: string; title: string; kind: string; time?: string; place?: string }[] = [];
  for (const e of evs) if (e.date.startsWith(month)) items.push({ date: e.date, title: e.title, kind: e.kind, time: e.time, place: e.location });
  const y = month.slice(0, 4);
  for (const e of emps) {
    if (e.birthday.startsWith(month.slice(5))) items.push({ date: `${y}-${e.birthday}`, title: `${e.name.split(" ")[0]}'s birthday`, kind: "birthday" });
    const yrs = Number(y) - Number(e.startDate.slice(0, 4));
    if (yrs > 0 && e.startDate.slice(5, 7) === month.slice(5)) items.push({ date: `${y}-${e.startDate.slice(5)}`, title: `${e.name.split(" ")[0]}: ${yrs} year${yrs > 1 ? "s" : ""} at Northwind`, kind: "anniversary" });
    if (e.startDate.startsWith(month)) items.push({ date: e.startDate, title: `${e.name.split(" ")[0]} joins`, kind: "joiner" });
  }
  for (const iv of ivs) if (iv.date.startsWith(month)) items.push({ date: iv.date, title: `Interview: ${iv.candidate}`, kind: "interview", time: iv.time });
  return items.sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
}

export async function getAnnouncements() {
  const names = await deptNames();
  return (await db.select().from(announcements).orderBy(desc(announcements.sendAt)).all()).map((a) => {
    const aud: string[] = JSON.parse(a.audience);
    return { ...a, audienceLabel: aud.includes("all") ? "Everyone" : aud.map((d) => names.get(d)).join(", "), channelList: JSON.parse(a.channels) as string[] };
  });
}

export async function getShoutouts(limit = 60) {
  const ppl = await people();
  return (await db.select().from(shoutouts).orderBy(desc(shoutouts.at), desc(shoutouts.id)).limit(limit).all()).map((s) => ({ ...s, from: ppl.get(s.fromId)?.name ?? "", to: ppl.get(s.toId)?.name ?? "", toTitle: ppl.get(s.toId)?.title ?? "" }));
}

export async function getSurveys() {
  return db.select().from(surveys).orderBy(desc(surveys.openAt)).all();
}

export async function getSurveyResults(id: number) {
  const s = await db.select().from(surveys).where(eq(surveys.id, id)).get();
  if (!s) return null;
  const qs = JSON.parse(s.questions) as { id: string; text: string }[];
  const resp = await db.select().from(surveyResponses).where(eq(surveyResponses.surveyId, id)).all();
  const invited = (await db.select().from(employees).all()).length;
  const names = await deptNames();
  const parsed = resp.map((r) => ({ dept: r.departmentId, a: JSON.parse(r.answers) as Record<string, number>, comment: r.comment }));
  const avg = (rows: typeof parsed, q: string) => (rows.length ? rows.reduce((t, r) => t + (r.a[q] ?? 0), 0) / rows.length : 0);
  const fav = (rows: typeof parsed, q: string) => (rows.length ? Math.round((rows.filter((r) => (r.a[q] ?? 0) >= 4).length / rows.length) * 100) : 0);
  const questions = qs.map((q) => ({ ...q, avg: Math.round(avg(parsed, q.id) * 10) / 10, fav: fav(parsed, q.id), dist: [1, 2, 3, 4, 5].map((v) => parsed.filter((r) => r.a[q.id] === v).length) }));
  const byDept = [...names.entries()].map(([id, name]) => {
    const rows = parsed.filter((r) => r.dept === id);
    return { id, name, n: rows.length, hidden: rows.length < MIN_GROUP, scores: qs.map((q) => fav(rows, q.id)) };
  });
  const overall = questions.length ? Math.round(questions.reduce((t, q) => t + q.fav, 0) / questions.length) : 0;
  return { survey: s, questions, byDept, overall, responses: parsed.length, invited, comments: [...new Set(parsed.map((p) => p.comment).filter(Boolean))] as string[] };
}

export async function getPulseTrend() {
  const all = (await db.select().from(surveys).all()).sort((a, b) => a.openAt.localeCompare(b.openAt));
  const out = [];
  for (const s of all) {
    const r = await getSurveyResults(s.id);
    if (r && r.responses) out.push({ label: shortDate(s.openAt.slice(0, 10)).split(" ")[1] + " " + s.openAt.slice(2, 4), overall: r.overall, participation: Math.round((r.responses / r.invited) * 100) });
  }
  return out;
}

export async function getInterviews() {
  const ppl = await people();
  return (await db.select().from(interviews).orderBy(interviews.date, interviews.time).all()).map((iv) => ({ ...iv, panelNames: (JSON.parse(iv.panel) as string[]).map((id) => ppl.get(id)?.name ?? id) }));
}

export async function hasAnswered(surveyId: number, employeeId: string) {
  return !!(await db.select().from(surveyParticipation).where(and(eq(surveyParticipation.surveyId, surveyId), eq(surveyParticipation.employeeId, employeeId))).get());
}

/* ---------- seed ---------- */

export async function seedCulture(NOW: string, rand: () => number) {
  for (const t of [events, announcements, shoutouts, surveys, surveyParticipation, surveyResponses, interviews]) await db.delete(t);
  const emps = await db.select().from(employees).all();

  const EV: [string, "wellness" | "fun" | "learning" | "townhall" | "celebration", string, string, string, string][] = [
    ["Fun Friday: games and small chops", "fun", "2027-01-08", "16:00", "3rd floor lounge", "Board games, ayo, and small chops."],
    ["Lunch & learn: Excel for everyone", "learning", "2027-01-12", "12:30", "Teams", "Pivot tables and XLOOKUP in 40 minutes."],
    ["Wellness Wednesday: desk stretch", "wellness", "2027-01-13", "12:00", "Boardroom", "15 minutes with a physio, open to all."],
    ["Fun Friday: FIFA tournament", "fun", "2027-01-15", "16:00", "3rd floor lounge", "Sales vs Operations, winner takes the trophy."],
    ["Q1 town hall and kick-off", "townhall", "2027-01-20", "10:00", "Main hall and Teams", "Results, plans and the Q1 awards."],
    ["Wellness Wednesday: free health checks", "wellness", "2027-01-20", "13:00", "Clinic room", "Blood pressure and sugar checks by our HMO."],
    ["Fun Friday: karaoke", "fun", "2027-01-22", "16:00", "3rd floor lounge", "Bring your best Afrobeats."],
    ["Wellness Wednesday: walking meeting day", "wellness", "2027-01-27", "08:00", "Everywhere", "Take one meeting on foot today."],
    ["Quiz night and January birthdays", "celebration", "2027-01-29", "17:00", "Rooftop", "Cake for everyone born in January."],
  ];
  await db.insert(events).values(EV.map(([title, kind, date, time, location, description]) => ({ title, kind, date, time, location, description })));

  await db.insert(announcements).values([
    { title: "Welcome Funmi and Kelechi to Northwind", body: "Please give a warm welcome to Funmi Ade (Marketing Associate) and Kelechi Obi (Junior Accountant). Say hello when you see them!", audience: '["all"]', channels: '["email","teams","app"]', sendAt: "2027-01-04T09:00", sentAt: "2027-01-04T09:00", reach: emps.length, createdBy: "e-amaka" },
    { title: "Q1 town hall on 20 January", body: "Our Q1 town hall is on Wednesday 20 January at 10:00 in the main hall and on Teams. Bring your questions for the leadership team.", audience: '["all"]', channels: '["email","teams"]', sendAt: "2027-01-06T09:00", sentAt: "2027-01-06T09:00", reach: emps.length, createdBy: "e-folake" },
    { title: "Sales: new commission sheet is live", body: "The January commission sheet is now on SharePoint. Check your figures before Friday.", audience: '["d-sales"]', channels: '["email","teams"]', sendAt: "2027-01-05T11:00", sentAt: "2027-01-05T11:00", reach: emps.filter((e) => e.departmentId === "d-sales").length, createdBy: "e-amaka" },
    { title: "Pension and HMO update for 2027", body: "Our HMO plan renews on 1 February with better dental cover. Check your dependants in the portal by 25 January.", audience: '["all"]', channels: '["email","app"]', sendAt: "2027-01-11T09:00", sentAt: null, reach: 0, createdBy: "e-amaka" },
  ]);

  const SO: [string, string, string, string, string, boolean, number][] = [
    ["e-tunde", "e-chidinma", "Customer first", "Stayed late to sort out the Lekki client's paperwork so they could close before the holidays.", "2027-01-06T17:10", true, 14],
    ["e-amaka", "e-musa", "Ownership", "Fixed the December overtime mistake for 9 people in one afternoon.", "2027-01-06T15:00", false, 9],
    ["e-chidinma", "e-david", "Teamwork", "Covered my client calls during my sick leave without being asked.", "2027-01-05T10:20", false, 7],
    ["e-blessing", "e-tobi", "Going the extra mile", "The new brand deck is beautiful and he did it in two days.", "2027-01-05T09:00", false, 11],
    ["e-emeka", "e-uche", "Ownership", "Kept every delivery on time through the fuel scarcity.", "2027-01-04T16:30", false, 6],
    ["e-folake", "e-amaka", "Customer first", "Answered every new-hire question over the break. Funmi said she felt at home from day one.", "2027-01-04T12:00", false, 12],
    ["e-aisha", "e-zainab", "Learning", "Taught the whole team the new reconciliation template.", "2026-12-30T11:00", false, 5],
    ["e-kunle", "e-yemi", "Going the extra mile", "Drove to Ibadan to save the Ojo account.", "2026-12-23T14:00", false, 8],
    ["e-ngozi", "e-kemi", "Teamwork", "Ran our Christmas campaign posts while I was on leave.", "2026-12-22T10:00", false, 4],
  ];
  await db.insert(shoutouts).values(SO.map(([fromId, toId, value, message, at, featured, claps]) => ({ fromId, toId, value, message, at, featured, claps })));

  // Pulse surveys: three closed months that improve, and January open now.
  const Q = JSON.stringify(QUESTIONS);
  const months: [string, string, string, "open" | "closed", number, number][] = [
    ["October pulse", "2026-10-05T09:00", "2026-10-16T17:00", "closed", 3.3, 0.68],
    ["November pulse", "2026-11-02T09:00", "2026-11-13T17:00", "closed", 3.6, 0.75],
    ["December pulse", "2026-12-01T09:00", "2026-12-11T17:00", "closed", 3.8, 0.82],
    ["January pulse", "2027-01-05T09:00", "2027-01-15T17:00", "open", 3.9, 0.57],
  ];
  const COMMENTS = ["The new HR desk makes letters so much faster.", "More flexible hours on Wednesdays please.", "Fun Fridays are the best part of the week.", "I'd like clearer targets from my manager.", "Training budget would help my growth.", "Tools are better now that we're on Microsoft 365."];
  for (const [title, openAt, closeAt, status, mean, rate] of months) {
    const s = await db.insert(surveys).values({ title, questions: Q, openAt, closeAt, status }).returning().get();
    const who = emps.filter((e) => rand() < rate && !(status === "open" && ["e-chidinma", "e-tunde"].includes(e.id)));
    // One insert per table, not one per person: a live database is a network hop away.
    const resp = who.map((e) => {
      const answers = Object.fromEntries(QUESTIONS.map((q, qi) => [q.id, Math.max(1, Math.min(5, Math.round(mean + (rand() - 0.5) * 2.4 + (qi === 3 ? -0.4 : 0) + (e.departmentId === "d-ops" ? -0.3 : 0))))]));
      return { surveyId: s.id, departmentId: e.departmentId, answers: JSON.stringify(answers), comment: rand() < 0.25 ? COMMENTS[Math.floor(rand() * COMMENTS.length)] : null };
    });
    if (resp.length) {
      await db.insert(surveyResponses).values(resp);
      await db.insert(surveyParticipation).values(who.map((e) => ({ surveyId: s.id, employeeId: e.id })));
    }
  }

  const IV: [string, string, string, string[], string, string, number, string][] = [
    ["Adaeze Umeh", "adaeze.umeh@gmail.com", "Sales Executive", ["e-tunde", "e-amaka"], "2027-01-08", "11:00", 45, "Teams meeting"],
    ["Bayo Ogunbiyi", "bayo.ogunbiyi@yahoo.com", "Sales Executive", ["e-tunde", "e-kunle"], "2027-01-11", "14:00", 45, "Meeting room 2"],
    ["Ifeoma Chukwu", "ifeoma.c@gmail.com", "Payroll Analyst", ["e-aisha", "e-musa", "e-amaka"], "2027-01-12", "10:00", 60, "Teams meeting"],
    ["Kola Adewale", "kola.adewale@outlook.com", "Fleet Coordinator", ["e-emeka", "e-amaka"], "2027-01-14", "09:30", 45, "Meeting room 1"],
  ];
  await db.insert(interviews).values(IV.map(([candidate, email, role, panel, date, time, minutes, location]) => ({ candidate, email, role, panel: JSON.stringify(panel), date, time, minutes, location, status: "scheduled" as const, createdAt: "2027-01-05T10:00" })));
}
