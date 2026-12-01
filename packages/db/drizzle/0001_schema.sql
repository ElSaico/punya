CREATE TYPE "public"."landing_pad" AS ENUM('S', 'M', 'L');--> statement-breakpoint
CREATE TYPE "public"."powerplay_state" AS ENUM('Unoccupied', 'Exploited', 'Fortified', 'Stronghold');--> statement-breakpoint
CREATE TYPE "public"."signal_kind" AS ENUM('megaship', 'resource-extraction-site', 'conflict-zone');--> statement-breakpoint
CREATE TABLE "cycles" (
	"started_at" timestamp with time zone PRIMARY KEY NOT NULL,
	"observed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hotspots" (
	"system_id64" bigint NOT NULL,
	"ring_name" text NOT NULL,
	"commodity" text NOT NULL,
	"count" integer NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "hotspots_system_id64_ring_name_commodity_pk" PRIMARY KEY("system_id64","ring_name","commodity")
);
--> statement-breakpoint
CREATE TABLE "market_commodities" (
	"station_id" bigint NOT NULL,
	"commodity" text NOT NULL,
	"buy_price" integer NOT NULL,
	"sell_price" integer NOT NULL,
	"stock" integer NOT NULL,
	"demand" integer NOT NULL,
	CONSTRAINT "market_commodities_station_id_commodity_pk" PRIMARY KEY("station_id","commodity")
);
--> statement-breakpoint
CREATE TABLE "market_snapshots" (
	"station_id" bigint PRIMARY KEY NOT NULL,
	"observed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rings" (
	"system_id64" bigint NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"distance_to_arrival_ls" double precision,
	"observed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rings_system_id64_name_pk" PRIMARY KEY("system_id64","name")
);
--> statement-breakpoint
CREATE TABLE "signals" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "signals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"system_id64" bigint NOT NULL,
	"kind" "signal_kind" NOT NULL,
	"name" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "signals_systemId64_kind_name_unique" UNIQUE("system_id64","kind","name")
);
--> statement-breakpoint
CREATE TABLE "stations" (
	"id" bigint PRIMARY KEY NOT NULL,
	"system_id64" bigint NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"landing_pad" "landing_pad",
	"services" text[] DEFAULT '{}' NOT NULL,
	"distance_to_arrival_ls" double precision,
	"observed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "systems" (
	"id64" bigint PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"z" double precision NOT NULL,
	"position" geometry(PointZ, 0) GENERATED ALWAYS AS (ST_MakePoint(x, y, z)) STORED,
	"powerplay_state" "powerplay_state" NOT NULL,
	"controlling_power" text,
	"powers" text[] DEFAULT '{}' NOT NULL,
	"state_progress" double precision,
	"reinforcement" integer,
	"undermining" integer,
	"conflict_progress" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"stronghold_carrier" boolean DEFAULT false NOT NULL,
	"observed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hotspots" ADD CONSTRAINT "hotspots_system_id64_ring_name_rings_system_id64_name_fk" FOREIGN KEY ("system_id64","ring_name") REFERENCES "public"."rings"("system_id64","name") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_commodities" ADD CONSTRAINT "market_commodities_station_id_market_snapshots_station_id_fk" FOREIGN KEY ("station_id") REFERENCES "public"."market_snapshots"("station_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_snapshots" ADD CONSTRAINT "market_snapshots_station_id_stations_id_fk" FOREIGN KEY ("station_id") REFERENCES "public"."stations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rings" ADD CONSTRAINT "rings_system_id64_systems_id64_fk" FOREIGN KEY ("system_id64") REFERENCES "public"."systems"("id64") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signals" ADD CONSTRAINT "signals_system_id64_systems_id64_fk" FOREIGN KEY ("system_id64") REFERENCES "public"."systems"("id64") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stations" ADD CONSTRAINT "stations_system_id64_systems_id64_fk" FOREIGN KEY ("system_id64") REFERENCES "public"."systems"("id64") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hotspots_commodity_index" ON "hotspots" USING btree ("commodity");--> statement-breakpoint
CREATE INDEX "market_commodities_commodity_index" ON "market_commodities" USING btree ("commodity");--> statement-breakpoint
CREATE INDEX "stations_system_id64_index" ON "stations" USING btree ("system_id64");--> statement-breakpoint
CREATE INDEX "systems_position_idx" ON "systems" USING gist ("position" gist_geometry_ops_nd);