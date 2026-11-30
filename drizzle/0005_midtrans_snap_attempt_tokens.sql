DO $$ BEGIN
  CREATE TYPE "public"."payment_attempt_status" AS ENUM('unpaid', 'pending', 'paid', 'failed', 'expired', 'refunded', 'anomaly');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."refund_status" AS ENUM('pending', 'processing', 'completed', 'failed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."refund_method" AS ENUM('gateway', 'manual_transfer');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "payment_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"provider_order_id" text NOT NULL,
	"provider_transaction_id" text,
	"amount" integer NOT NULL,
	"method" text,
	"status" "payment_attempt_status" DEFAULT 'pending' NOT NULL,
	"provider_status" text,
	"snap_token" text,
	"snap_redirect_url" text,
	"expires_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"last_synced_at" timestamp with time zone,
	"raw_status_response" jsonb,
	"is_anomaly" boolean DEFAULT false NOT NULL,
	"anomaly_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "payment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_attempt_id" uuid NOT NULL,
	"provider_order_id" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"event_type" text NOT NULL,
	"status" text NOT NULL,
	"sanitized_payload" jsonb,
	"is_anomaly" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"complaint_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"payment_attempt_id" uuid,
	"reference_code" text NOT NULL,
	"amount_idr" integer NOT NULL,
	"reason" text NOT NULL,
	"status" "refund_status" DEFAULT 'pending' NOT NULL,
	"refund_method" "refund_method" DEFAULT 'gateway' NOT NULL,
	"processed_by" uuid,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refunds_amount_positive" CHECK ("refunds"."amount_idr" > 0)
);--> statement-breakpoint
ALTER TABLE "payment_attempts" ADD COLUMN IF NOT EXISTS "snap_token" text;--> statement-breakpoint
ALTER TABLE "payment_attempts" ADD COLUMN IF NOT EXISTS "snap_redirect_url" text;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payment_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("payment_attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_complaint_id_complaints_id_fk" FOREIGN KEY ("complaint_id") REFERENCES "public"."complaints"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("payment_attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_processed_by_user_profiles_user_id_fk" FOREIGN KEY ("processed_by") REFERENCES "public"."user_profiles"("user_id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "payment_attempts_provider_order_id_unique" ON "payment_attempts" USING btree ("provider_order_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_attempts_order_id_idx" ON "payment_attempts" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_attempts_status_idx" ON "payment_attempts" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_attempts_is_anomaly_idx" ON "payment_attempts" USING btree ("is_anomaly");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "payment_events_dedupe_key_unique" ON "payment_events" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_events_attempt_id_idx" ON "payment_events" USING btree ("payment_attempt_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_events_provider_order_id_idx" ON "payment_events" USING btree ("provider_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "refunds_reference_code_uq" ON "refunds" USING btree ("reference_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "refunds_complaint_id_idx" ON "refunds" USING btree ("complaint_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "refunds_order_id_idx" ON "refunds" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "refunds_status_idx" ON "refunds" USING btree ("status");
