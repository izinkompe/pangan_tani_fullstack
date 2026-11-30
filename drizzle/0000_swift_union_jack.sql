CREATE TYPE "public"."commodity_condition" AS ENUM('fresh_surplus', 'ripe_urgent', 'grade_b', 'cosmetic_imperfect');--> statement-breakpoint
CREATE TYPE "public"."complaint_status" AS ENUM('open', 'in_investigation', 'resolved', 'closed');--> statement-breakpoint
CREATE TYPE "public"."complaint_type" AS ENUM('weight_discrepancy', 'quality_issue', 'pickup_failure', 'cancellation_request', 'other');--> statement-breakpoint
CREATE TYPE "public"."farmer_type" AS ENUM('individual', 'farmer_group', 'cooperative', 'agribusiness');--> statement-breakpoint
CREATE TYPE "public"."need_status" AS ENUM('open', 'fulfilled', 'closed');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('order_update', 'payment_reminder', 'payment_verified', 'schedule_proposal', 'matched_offer', 'system_alert');--> statement-breakpoint
CREATE TYPE "public"."offer_status" AS ENUM('draft', 'active', 'closed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('pending_payment', 'payment_submitted', 'payment_verified', 'ready_for_pickup', 'completed', 'cancelled', 'disputed');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'under_review', 'verified', 'rejected', 'expired');--> statement-breakpoint
CREATE TYPE "public"."schedule_proposal_status" AS ENUM('none', 'pending', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_type" AS ENUM('reserve', 'release', 'sold', 'adjustment', 'restock');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('buyer', 'farmer', 'admin');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"role" "user_role" DEFAULT 'buyer' NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"phone_verified" boolean DEFAULT false NOT NULL,
	"organization" text,
	"avatar_url" text,
	"is_verified_farmer" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text NOT NULL,
	"area_name" text NOT NULL,
	"full_address" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"notify_expiring_offers" boolean DEFAULT true NOT NULL,
	"notify_price_drops" boolean DEFAULT true NOT NULL,
	"notify_order_updates" boolean DEFAULT true NOT NULL,
	"notify_needs_board" boolean DEFAULT true NOT NULL,
	"preferred_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"max_radius_km" integer DEFAULT 25 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_profiles" (
	"farmer_id" uuid PRIMARY KEY NOT NULL,
	"farmer_type" "farmer_type" DEFAULT 'individual' NOT NULL,
	"farm_name" text NOT NULL,
	"commodities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pickup_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_stores" (
	"farmer_id" uuid PRIMARY KEY NOT NULL,
	"store_name" text NOT NULL,
	"bio" text,
	"logo_url" text,
	"cover_url" text,
	"area_name" text NOT NULL,
	"operating_hours" text,
	"pickup_instructions" text,
	"is_open" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_bank_accounts" (
	"farmer_id" uuid PRIMARY KEY NOT NULL,
	"bank_name" text NOT NULL,
	"account_number" text NOT NULL,
	"account_holder_name" text NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_farms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"farmer_id" uuid NOT NULL,
	"name" text NOT NULL,
	"area_name" text NOT NULL,
	"full_address" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"commodities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pickup_notes" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"farmer_id" uuid NOT NULL,
	"id_card_number" text NOT NULL,
	"identity_object_key" text NOT NULL,
	"farm_object_key" text NOT NULL,
	"status" "verification_status" DEFAULT 'pending' NOT NULL,
	"reviewer_id" uuid,
	"review_notes" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"farmer_id" uuid NOT NULL,
	"farm_id" uuid,
	"commodity_name" text NOT NULL,
	"category" text NOT NULL,
	"condition" "commodity_condition" NOT NULL,
	"status" "offer_status" DEFAULT 'draft' NOT NULL,
	"description" text NOT NULL,
	"price_per_kg" integer NOT NULL,
	"min_order_kg" numeric(10, 3) DEFAULT '1.000' NOT NULL,
	"available_stock_kg" numeric(10, 3) NOT NULL,
	"reserved_stock_kg" numeric(10, 3) DEFAULT '0.000' NOT NULL,
	"sold_stock_kg" numeric(10, 3) DEFAULT '0.000' NOT NULL,
	"harvest_date" timestamp with time zone NOT NULL,
	"order_deadline" timestamp with time zone NOT NULL,
	"pickup_address_area" text NOT NULL,
	"pickup_full_address" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"dynamic_price_rule" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "offers_available_stock_non_negative" CHECK ("offers"."available_stock_kg" >= 0),
	CONSTRAINT "offers_reserved_stock_non_negative" CHECK ("offers"."reserved_stock_kg" >= 0),
	CONSTRAINT "offers_sold_stock_non_negative" CHECK ("offers"."sold_stock_kg" >= 0),
	CONSTRAINT "offers_price_positive" CHECK ("offers"."price_per_kg" > 0)
);
--> statement-breakpoint
CREATE TABLE "offer_schedule_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"date" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offer_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"object_key" text NOT NULL,
	"url" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_featured_offers" (
	"farmer_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "farmer_featured_offers_farmer_id_offer_id_pk" PRIMARY KEY("farmer_id","offer_id")
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"farmer_id" uuid NOT NULL,
	"status" "order_status" DEFAULT 'pending_payment' NOT NULL,
	"commodity_name_snapshot" text NOT NULL,
	"price_per_kg_snapshot" integer NOT NULL,
	"quantity_kg" numeric(10, 3) NOT NULL,
	"total_price" integer NOT NULL,
	"confirmed_weight_kg" numeric(10, 3),
	"weight_discrepancy_note" text,
	"schedule_slot_snapshot" jsonb NOT NULL,
	"proposed_schedule_slot" jsonb,
	"schedule_proposal_status" "schedule_proposal_status" DEFAULT 'none' NOT NULL,
	"bank_account_snapshot" jsonb NOT NULL,
	"pickup_address_snapshot" text NOT NULL,
	"buyer_address_snapshot" jsonb,
	"contact_name" text,
	"contact_phone" text,
	"notes" text,
	"payment_deadline_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_quantity_positive" CHECK ("orders"."quantity_kg" > 0),
	CONSTRAINT "orders_total_price_positive" CHECK ("orders"."total_price" > 0)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"amount" integer NOT NULL,
	"proof_object_key" text,
	"notes" text,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"order_id" uuid,
	"actor_id" uuid,
	"type" "stock_movement_type" NOT NULL,
	"quantity_kg" numeric(10, 3) NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "idempotency_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"buyer_id" uuid NOT NULL,
	"key" text NOT NULL,
	"order_id" uuid NOT NULL,
	"response_snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_favorite_offers" (
	"user_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_favorite_offers_user_id_offer_id_pk" PRIMARY KEY("user_id","offer_id")
);
--> statement-breakpoint
CREATE TABLE "bookmark_lists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmark_list_items" (
	"list_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_list_items_list_id_offer_id_pk" PRIMARY KEY("list_id","offer_id")
);
--> statement-breakpoint
CREATE TABLE "farmer_follows" (
	"user_id" uuid NOT NULL,
	"farmer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "farmer_follows_user_id_farmer_id_pk" PRIMARY KEY("user_id","farmer_id")
);
--> statement-breakpoint
CREATE TABLE "farmer_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"farmer_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"comment" text NOT NULL,
	"farmer_reply" text,
	"farmer_replied_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "farmer_reviews_rating_range" CHECK ("farmer_reviews"."rating" >= 1 AND "farmer_reviews"."rating" <= 5)
);
--> statement-breakpoint
CREATE TABLE "review_helpful_votes" (
	"review_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_helpful_votes_review_id_user_id_pk" PRIMARY KEY("review_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "need_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"buyer_id" uuid NOT NULL,
	"commodity_name" text NOT NULL,
	"category" text NOT NULL,
	"quantity_kg" numeric(10, 3) NOT NULL,
	"max_price_per_kg" integer,
	"area_name" text NOT NULL,
	"needed_by" timestamp with time zone NOT NULL,
	"notes" text,
	"status" "need_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "need_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"need_request_id" uuid NOT NULL,
	"farmer_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"offered_quantity_kg" numeric(10, 3) NOT NULL,
	"price_per_kg" integer NOT NULL,
	"message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"farmer_id" uuid NOT NULL,
	"type" "complaint_type" NOT NULL,
	"status" "complaint_status" DEFAULT 'open' NOT NULL,
	"description" text NOT NULL,
	"resolution_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "complaint_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"complaint_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "complaint_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"complaint_id" uuid NOT NULL,
	"message_id" uuid,
	"object_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_key" text NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"href" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "carbon_factors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" text NOT NULL,
	"label" text NOT NULL,
	"co2e_kg_per_kg" numeric(8, 3) NOT NULL,
	"source" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid NOT NULL,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"before_state" jsonb,
	"after_state" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_addresses" ADD CONSTRAINT "user_addresses_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_profiles" ADD CONSTRAINT "farmer_profiles_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_stores" ADD CONSTRAINT "farmer_stores_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_bank_accounts" ADD CONSTRAINT "farmer_bank_accounts_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_farms" ADD CONSTRAINT "farmer_farms_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_verifications" ADD CONSTRAINT "farmer_verifications_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_verifications" ADD CONSTRAINT "farmer_verifications_reviewer_id_user_profiles_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_farm_id_farmer_farms_id_fk" FOREIGN KEY ("farm_id") REFERENCES "public"."farmer_farms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offer_schedule_slots" ADD CONSTRAINT "offer_schedule_slots_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offer_photos" ADD CONSTRAINT "offer_photos_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_featured_offers" ADD CONSTRAINT "farmer_featured_offers_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_featured_offers" ADD CONSTRAINT "farmer_featured_offers_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_buyer_id_user_profiles_user_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_verified_by_user_profiles_user_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."user_profiles"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_actor_id_user_profiles_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_buyer_id_user_profiles_user_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_favorite_offers" ADD CONSTRAINT "user_favorite_offers_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_favorite_offers" ADD CONSTRAINT "user_favorite_offers_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark_lists" ADD CONSTRAINT "bookmark_lists_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark_list_items" ADD CONSTRAINT "bookmark_list_items_list_id_bookmark_lists_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."bookmark_lists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark_list_items" ADD CONSTRAINT "bookmark_list_items_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_follows" ADD CONSTRAINT "farmer_follows_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_follows" ADD CONSTRAINT "farmer_follows_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_reviews" ADD CONSTRAINT "farmer_reviews_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_reviews" ADD CONSTRAINT "farmer_reviews_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_reviews" ADD CONSTRAINT "farmer_reviews_buyer_id_user_profiles_user_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_helpful_votes" ADD CONSTRAINT "review_helpful_votes_review_id_farmer_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."farmer_reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_helpful_votes" ADD CONSTRAINT "review_helpful_votes_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need_requests" ADD CONSTRAINT "need_requests_buyer_id_user_profiles_user_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need_responses" ADD CONSTRAINT "need_responses_need_request_id_need_requests_id_fk" FOREIGN KEY ("need_request_id") REFERENCES "public"."need_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need_responses" ADD CONSTRAINT "need_responses_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need_responses" ADD CONSTRAINT "need_responses_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_buyer_id_user_profiles_user_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_farmer_id_user_profiles_user_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_messages" ADD CONSTRAINT "complaint_messages_complaint_id_complaints_id_fk" FOREIGN KEY ("complaint_id") REFERENCES "public"."complaints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_messages" ADD CONSTRAINT "complaint_messages_sender_id_user_profiles_user_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_attachments" ADD CONSTRAINT "complaint_attachments_complaint_id_complaints_id_fk" FOREIGN KEY ("complaint_id") REFERENCES "public"."complaints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_attachments" ADD CONSTRAINT "complaint_attachments_message_id_complaint_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."complaint_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_user_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_user_profiles_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user_profiles"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_profiles_role_idx" ON "user_profiles" USING btree ("role");--> statement-breakpoint
CREATE INDEX "user_addresses_user_id_idx" ON "user_addresses" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_addresses_single_default_idx" ON "user_addresses" USING btree ("user_id") WHERE "user_addresses"."is_default" = true;--> statement-breakpoint
CREATE INDEX "farmer_farms_farmer_id_idx" ON "farmer_farms" USING btree ("farmer_id");--> statement-breakpoint
CREATE INDEX "farmer_verifications_farmer_id_idx" ON "farmer_verifications" USING btree ("farmer_id");--> statement-breakpoint
CREATE INDEX "farmer_verifications_status_idx" ON "farmer_verifications" USING btree ("status");--> statement-breakpoint
CREATE INDEX "offers_status_deadline_idx" ON "offers" USING btree ("status","order_deadline");--> statement-breakpoint
CREATE INDEX "offers_farmer_status_idx" ON "offers" USING btree ("farmer_id","status");--> statement-breakpoint
CREATE INDEX "offers_category_status_idx" ON "offers" USING btree ("category","status");--> statement-breakpoint
CREATE INDEX "offer_schedule_slots_offer_id_idx" ON "offer_schedule_slots" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX "offer_photos_offer_id_idx" ON "offer_photos" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX "orders_buyer_status_idx" ON "orders" USING btree ("buyer_id","status");--> statement-breakpoint
CREATE INDEX "orders_farmer_status_idx" ON "orders" USING btree ("farmer_id","status");--> statement-breakpoint
CREATE INDEX "orders_status_deadline_idx" ON "orders" USING btree ("status","payment_deadline_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_order_id_unique" ON "payments" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "payments_status_idx" ON "payments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "stock_movements_offer_id_idx" ON "stock_movements" USING btree ("offer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_keys_buyer_key_unique" ON "idempotency_keys" USING btree ("buyer_id","key");--> statement-breakpoint
CREATE INDEX "bookmark_lists_user_id_idx" ON "bookmark_lists" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "farmer_reviews_order_id_unique" ON "farmer_reviews" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "farmer_reviews_farmer_id_idx" ON "farmer_reviews" USING btree ("farmer_id");--> statement-breakpoint
CREATE INDEX "need_requests_status_idx" ON "need_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "need_requests_buyer_id_idx" ON "need_requests" USING btree ("buyer_id");--> statement-breakpoint
CREATE INDEX "need_responses_need_request_id_idx" ON "need_responses" USING btree ("need_request_id");--> statement-breakpoint
CREATE INDEX "complaints_order_id_idx" ON "complaints" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "complaints_buyer_id_idx" ON "complaints" USING btree ("buyer_id");--> statement-breakpoint
CREATE INDEX "complaints_farmer_id_idx" ON "complaints" USING btree ("farmer_id");--> statement-breakpoint
CREATE INDEX "complaint_messages_complaint_id_idx" ON "complaint_messages" USING btree ("complaint_id");--> statement-breakpoint
CREATE INDEX "complaint_attachments_complaint_id_idx" ON "complaint_attachments" USING btree ("complaint_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_user_event_key_unique" ON "notifications" USING btree ("user_id","event_key");--> statement-breakpoint
CREATE INDEX "notifications_user_unread_created_idx" ON "notifications" USING btree ("user_id","is_read","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_cursor_idx" ON "notifications" USING btree ("user_id","created_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "carbon_factors_category_unique" ON "carbon_factors" USING btree ("category");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "audit_logs_target_idx" ON "audit_logs" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");