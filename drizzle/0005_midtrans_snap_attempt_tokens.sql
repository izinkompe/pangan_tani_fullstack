ALTER TABLE "payment_attempts" ADD COLUMN IF NOT EXISTS "snap_token" text;
ALTER TABLE "payment_attempts" ADD COLUMN IF NOT EXISTS "snap_redirect_url" text;
