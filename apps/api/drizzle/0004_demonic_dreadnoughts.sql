CREATE TABLE "tenant_member_password_resets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_member_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "tenant_memberships_tenant_user_uq";--> statement-breakpoint
ALTER TABLE "tenant_memberships" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD COLUMN "invited_by_membership_id" uuid;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD COLUMN "accepted_by_membership_id" uuid;--> statement-breakpoint
ALTER TABLE "tenant_memberships" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "tenant_memberships" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "tenant_memberships" ADD COLUMN "password_hash" text;--> statement-breakpoint
ALTER TABLE "tenant_memberships" ADD COLUMN "email_verified_at" timestamp with time zone;--> statement-breakpoint
UPDATE "tenant_memberships" AS m
SET
	"email" = LOWER(u."email"),
	"name" = u."name",
	"email_verified_at" = CASE WHEN u."email_verified" THEN NOW() ELSE NULL END
FROM "user" AS u
WHERE m."user_id" = u."id" AND (m."email" IS NULL OR m."name" IS NULL);--> statement-breakpoint
ALTER TABLE "tenant_memberships" ALTER COLUMN "email" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "tenant_memberships" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "tenant_member_password_resets" ADD CONSTRAINT "tenant_member_password_resets_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_password_resets" ADD CONSTRAINT "tenant_member_password_resets_tenant_membership_fk" FOREIGN KEY ("tenant_id","membership_id") REFERENCES "public"."tenant_memberships"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_sessions" ADD CONSTRAINT "tenant_member_sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_sessions" ADD CONSTRAINT "tenant_member_sessions_tenant_membership_fk" FOREIGN KEY ("tenant_id","membership_id") REFERENCES "public"."tenant_memberships"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_member_password_resets_token_hash_uq" ON "tenant_member_password_resets" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "tenant_member_password_resets_membership_idx" ON "tenant_member_password_resets" USING btree ("tenant_id","membership_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_member_sessions_token_hash_uq" ON "tenant_member_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "tenant_member_sessions_membership_idx" ON "tenant_member_sessions" USING btree ("tenant_id","membership_id");--> statement-breakpoint
CREATE INDEX "tenant_member_sessions_expires_idx" ON "tenant_member_sessions" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_invited_by_membership_id_tenant_memberships_id_fk" FOREIGN KEY ("invited_by_membership_id") REFERENCES "public"."tenant_memberships"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_accepted_by_membership_id_tenant_memberships_id_fk" FOREIGN KEY ("accepted_by_membership_id") REFERENCES "public"."tenant_memberships"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tenant_invitations_invited_by_membership_idx" ON "tenant_invitations" USING btree ("invited_by_membership_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_memberships_tenant_email_uq" ON "tenant_memberships" USING btree ("tenant_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_memberships_tenant_user_uq" ON "tenant_memberships" USING btree ("tenant_id","user_id") WHERE "tenant_memberships"."user_id" IS NOT NULL;