ALTER TYPE "public"."verification_status" ADD VALUE IF NOT EXISTS 'under_review';
--> statement-breakpoint
ALTER TYPE "public"."verification_status" ADD VALUE IF NOT EXISTS 'revision_needed';
--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'schedule_response';
--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'farmer_verification_update';
--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'complaint_update';
--> statement-breakpoint
ALTER TABLE "farmer_verifications" ADD COLUMN "identity_review_note" text;
--> statement-breakpoint
ALTER TABLE "farmer_verifications" ADD COLUMN "farm_review_note" text;
--> statement-breakpoint
ALTER TABLE "farmer_verifications" ADD COLUMN "profile_review_note" text;
