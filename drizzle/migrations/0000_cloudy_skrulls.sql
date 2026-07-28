CREATE TYPE "public"."activity_category" AS ENUM('project', 'game', 'hobby', 'other');--> statement-breakpoint
CREATE TYPE "public"."activity_status" AS ENUM('active', 'paused', 'done');--> statement-breakpoint
CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" "activity_category" NOT NULL,
	"status" "activity_status" DEFAULT 'active' NOT NULL,
	"link" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status_changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
