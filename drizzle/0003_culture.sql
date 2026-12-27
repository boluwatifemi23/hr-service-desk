CREATE TABLE `events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`kind` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`location` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`posted_at` text
);
--> statement-breakpoint
CREATE TABLE `announcements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`audience` text NOT NULL,
	`channels` text NOT NULL,
	`send_at` text NOT NULL,
	`sent_at` text,
	`reach` integer DEFAULT 0 NOT NULL,
	`created_by` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shoutouts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`from_id` text NOT NULL,
	`to_id` text NOT NULL,
	`value` text NOT NULL,
	`message` text NOT NULL,
	`at` text NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`claps` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `surveys` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`questions` text NOT NULL,
	`open_at` text NOT NULL,
	`close_at` text NOT NULL,
	`status` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `survey_participation` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`survey_id` integer NOT NULL,
	`employee_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `survey_responses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`survey_id` integer NOT NULL,
	`department_id` text NOT NULL,
	`answers` text NOT NULL,
	`comment` text
);
--> statement-breakpoint
CREATE TABLE `interviews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`candidate` text NOT NULL,
	`email` text NOT NULL,
	`role` text NOT NULL,
	`panel` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`minutes` integer NOT NULL,
	`location` text NOT NULL,
	`status` text NOT NULL,
	`reminded_at` text,
	`created_at` text NOT NULL
);
