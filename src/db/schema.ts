import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const departments = sqliteTable("departments", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  managerId: text("manager_id"),
});

export const employees = sqliteTable("employees", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  title: text("title").notNull(),
  departmentId: text("department_id").notNull(),
  managerId: text("manager_id"),
  role: text("role", { enum: ["head_hr", "hr_admin", "manager", "staff"] }).notNull(),
  startDate: text("start_date").notNull(),
  birthday: text("birthday").notNull(), // MM-DD
  onboardingPct: integer("onboarding_pct").notNull().default(100),
});

export const requests = sqliteTable("requests", {
  id: text("id").primaryKey(), // HR-2027-0142
  type: text("type").notNull(),
  title: text("title").notNull(),
  requesterId: text("requester_id").notNull(),
  stage: text("stage", { enum: ["submitted", "manager", "hr", "payroll", "done", "rejected"] }).notNull(),
  assigneeId: text("assignee_id"),
  createdAt: text("created_at").notNull(),
  stageSince: text("stage_since").notNull(),
  resolvedAt: text("resolved_at"),
  remindedAt: text("reminded_at"),
  escalated: integer("escalated", { mode: "boolean" }).notNull().default(false),
  details: text("details").notNull().default("{}"),
  missingDocs: integer("missing_docs", { mode: "boolean" }).notNull().default(false),
});

export const requestEvents = sqliteTable("request_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: text("request_id").notNull(),
  actor: text("actor").notNull(),
  kind: text("kind", { enum: ["submitted", "routed", "reminded", "escalated", "approved", "rejected", "note"] }).notNull(),
  message: text("message").notNull(),
  at: text("at").notNull(),
});

export const automationLog = sqliteTable("automation_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  rule: text("rule").notNull(),
  message: text("message").notNull(),
  requestId: text("request_id"),
  at: text("at").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const routes = sqliteTable("routes", {
  type: text("type").primaryKey(),
  steps: text("steps").notNull(), // JSON array: ["manager","hr"]
  remindHours: real("remind_hours").notNull(),
  escalateHours: real("escalate_hours").notNull(),
});

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recipientId: text("recipient_id").notNull(),
  kind: text("kind").notNull(), // approval, reminder, escalated, approved, rejected, received, done, docs, birthday
  title: text("title").notNull(),
  body: text("body").notNull(),
  link: text("link").notNull(),
  requestId: text("request_id"),
  at: text("at").notNull(),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
});

/** Every email and Teams message the system "sends" (simulated in the demo). */
export const outbox = sqliteTable("outbox", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  channel: text("channel", { enum: ["email", "teams"] }).notNull(),
  toId: text("to_id"), // employee id, or null for a channel post
  toLabel: text("to_label").notNull(), // "Amaka Eze <amaka.eze@northwind.ng>" or "#general"
  subject: text("subject").notNull(),
  body: text("body").notNull(), // plain text paragraphs separated by \n\n
  facts: text("facts").notNull().default("[]"), // JSON [[label, value]] shown as a table / Teams facts
  cta: text("cta"), // button label
  link: text("link"),
  requestId: text("request_id"),
  at: text("at").notNull(),
});

export const onboardingTasks = sqliteTable("onboarding_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  hireId: text("hire_id").notNull(),
  title: text("title").notNull(),
  owner: text("owner", { enum: ["hr", "it", "facilities", "manager"] }).notNull(),
  dueDate: text("due_date").notNull(), // YYYY-MM-DD
  doneAt: text("done_at"),
  chasedAt: text("chased_at"),
});

export const staffDocuments = sqliteTable("staff_documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  employeeId: text("employee_id").notNull(),
  kind: text("kind").notNull(), // id, certificate, guarantor, nysc, photo, bank
  status: text("status", { enum: ["missing", "received", "verified"] }).notNull(),
  fileName: text("file_name"),
  updatedAt: text("updated_at"),
  remindedAt: text("reminded_at"),
});
