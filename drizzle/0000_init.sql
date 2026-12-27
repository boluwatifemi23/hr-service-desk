CREATE TABLE `automation_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`rule` text NOT NULL,
	`message` text NOT NULL,
	`request_id` text,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `departments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`manager_id` text
);
--> statement-breakpoint
CREATE TABLE `employees` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`title` text NOT NULL,
	`department_id` text NOT NULL,
	`manager_id` text,
	`role` text NOT NULL,
	`start_date` text NOT NULL,
	`birthday` text NOT NULL,
	`onboarding_pct` integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `request_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_id` text NOT NULL,
	`actor` text NOT NULL,
	`kind` text NOT NULL,
	`message` text NOT NULL,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`requester_id` text NOT NULL,
	`stage` text NOT NULL,
	`assignee_id` text,
	`created_at` text NOT NULL,
	`stage_since` text NOT NULL,
	`resolved_at` text,
	`reminded_at` text,
	`escalated` integer DEFAULT false NOT NULL,
	`details` text DEFAULT '{}' NOT NULL,
	`missing_docs` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `routes` (
	`type` text PRIMARY KEY NOT NULL,
	`steps` text NOT NULL,
	`remind_hours` real NOT NULL,
	`escalate_hours` real NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
