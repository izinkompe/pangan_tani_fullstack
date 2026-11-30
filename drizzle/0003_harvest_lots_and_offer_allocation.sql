CREATE TABLE "harvest_lots" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "farmer_id" uuid NOT NULL,
  "farm_id" uuid,
  "commodity_name" text NOT NULL,
  "category" text NOT NULL,
  "condition" "commodity_condition" NOT NULL,
  "harvest_date" timestamp with time zone NOT NULL,
  "total_harvested_kg" numeric(10, 3) NOT NULL,
  "allocated_kg" numeric(10, 3) DEFAULT '0.000' NOT NULL,
  "notes" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "harvest_lots_total_positive" CHECK ("harvest_lots"."total_harvested_kg" > 0),
  CONSTRAINT "harvest_lots_allocated_non_negative" CHECK ("harvest_lots"."allocated_kg" >= 0),
  CONSTRAINT "harvest_lots_allocated_lte_total" CHECK ("harvest_lots"."allocated_kg" <= "harvest_lots"."total_harvested_kg")
);
--> statement-breakpoint
ALTER TABLE "harvest_lots" ADD CONSTRAINT "harvest_lots_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "harvest_lots" ADD CONSTRAINT "harvest_lots_farm_id_farmer_farms_id_fk" FOREIGN KEY ("farm_id") REFERENCES "public"."farmer_farms"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "idx_harvest_lots_farmer_date" ON "harvest_lots" USING btree ("farmer_id","harvest_date");
--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "harvest_lot_id" uuid;
--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "unfit_stock_kg" numeric(10, 3) DEFAULT '0.000' NOT NULL;
--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_harvest_lot_id_harvest_lots_id_fk" FOREIGN KEY ("harvest_lot_id") REFERENCES "public"."harvest_lots"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_unfit_stock_non_negative" CHECK ("offers"."unfit_stock_kg" >= 0);
