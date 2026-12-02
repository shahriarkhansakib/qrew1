CREATE TABLE "permissions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"catalog_code" text NOT NULL,
	"key" text NOT NULL,
	"scope_type" text NOT NULL,
	"module_key" text NOT NULL,
	"description" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_invitations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role_id" uuid NOT NULL,
	"office_id" uuid,
	"office_role_id" uuid,
	"token_hash" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"invited_by_user_id" uuid,
	"accepted_by_user_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "roles_tenant_scope_key_uq";--> statement-breakpoint
ALTER TABLE "roles" ADD COLUMN "office_id" uuid;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_office_role_id_roles_id_fk" FOREIGN KEY ("office_role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_invited_by_user_id_user_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_accepted_by_user_id_user_id_fk" FOREIGN KEY ("accepted_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_tenant_office_fk" FOREIGN KEY ("tenant_id","office_id") REFERENCES "public"."offices"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "permissions_catalog_code_uq" ON "permissions" USING btree ("catalog_code");--> statement-breakpoint
CREATE UNIQUE INDEX "permissions_key_uq" ON "permissions" USING btree ("key");--> statement-breakpoint
CREATE INDEX "permissions_scope_type_idx" ON "permissions" USING btree ("scope_type");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_invitations_token_hash_uq" ON "tenant_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_invitations_pending_email_uq" ON "tenant_invitations" USING btree ("tenant_id","email") WHERE "tenant_invitations"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "tenant_invitations_tenant_id_idx" ON "tenant_invitations" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "tenant_invitations_email_idx" ON "tenant_invitations" USING btree ("email");--> statement-breakpoint
CREATE INDEX "tenant_invitations_role_id_idx" ON "tenant_invitations" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "tenant_invitations_office_id_idx" ON "tenant_invitations" USING btree ("office_id");--> statement-breakpoint
CREATE INDEX "tenant_invitations_office_role_id_idx" ON "tenant_invitations" USING btree ("office_role_id");--> statement-breakpoint
CREATE INDEX "tenant_invitations_invited_by_idx" ON "tenant_invitations" USING btree ("invited_by_user_id");--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_tenant_office_fk" FOREIGN KEY ("tenant_id","office_id") REFERENCES "public"."offices"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "roles_office_scope_key_uq" ON "roles" USING btree ("tenant_id","office_id","key") WHERE "roles"."office_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "roles_office_id_idx" ON "roles" USING btree ("office_id");--> statement-breakpoint
CREATE UNIQUE INDEX "roles_tenant_scope_key_uq" ON "roles" USING btree ("tenant_id","scope_type","key") WHERE "roles"."tenant_id" IS NOT NULL AND "roles"."office_id" IS NULL;