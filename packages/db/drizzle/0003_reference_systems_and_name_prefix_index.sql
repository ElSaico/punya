CREATE TYPE "public"."reference_system_source" AS ENUM('edsm', 'spansh');--> statement-breakpoint
CREATE TABLE "reference_systems" (
	"name" text PRIMARY KEY NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"z" double precision NOT NULL,
	"source" "reference_system_source" NOT NULL,
	"resolved_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "reference_systems_lower_name_idx" ON "reference_systems" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "systems_name_prefix_idx" ON "systems" USING btree (lower("name") text_pattern_ops);