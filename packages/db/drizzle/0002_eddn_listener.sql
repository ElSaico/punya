CREATE TABLE "eddn_status" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"last_message_at" timestamp with time zone NOT NULL,
	CONSTRAINT "eddn_status_single_row" CHECK ("eddn_status"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "systems" ADD COLUMN "stronghold_carrier_observed_at" timestamp with time zone;