ALTER TABLE `jam_settings` RENAME COLUMN "maintainer_role" TO "staff_role";--> statement-breakpoint
CREATE TABLE `jam_blacklist` (
	`user_id` text PRIMARY KEY NOT NULL,
	`reason` text,
	`created_at` integer
);
