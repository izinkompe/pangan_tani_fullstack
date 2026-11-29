ALTER TYPE "public"."order_status" RENAME VALUE 'payment_verified' TO 'processing';--> statement-breakpoint
ALTER TYPE "public"."commodity_condition" RENAME VALUE 'fresh_surplus' TO 'surplus';--> statement-breakpoint
ALTER TYPE "public"."commodity_condition" RENAME VALUE 'cosmetic_imperfect' TO 'imperfect_shape';--> statement-breakpoint
ALTER TYPE "public"."stock_movement_type" ADD VALUE IF NOT EXISTS 'discarded';--> statement-breakpoint
CREATE TYPE "public"."farm_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."restock_decision" AS ENUM('restocked', 'discarded');--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "schedule_proposal_note" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "receipt_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "restock_decision" "restock_decision";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "restock_decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "restock_note" text;--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "condition_note" text;--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "surplus_reason" text;--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "estimated_portion_note" text;--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "dynamic_price_starts_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "farmer_farms" ADD COLUMN "status" "farm_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "farmer_stores" ADD COLUMN "primary_commodities" jsonb DEFAULT '[]'::jsonb NOT NULL;
