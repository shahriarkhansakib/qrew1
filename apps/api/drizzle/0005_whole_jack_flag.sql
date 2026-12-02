CREATE TABLE "office_assignment_roles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"office_id" uuid NOT NULL,
	"assignment_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_member_roles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "office_assignments" ADD CONSTRAINT "office_assignments_tenant_office_id_uq" UNIQUE("tenant_id","office_id","id");--> statement-breakpoint
ALTER TABLE "office_assignment_roles" ADD CONSTRAINT "office_assignment_roles_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "office_assignment_roles" ADD CONSTRAINT "office_assignment_roles_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "office_assignment_roles" ADD CONSTRAINT "office_assignment_roles_tenant_office_assignment_fk" FOREIGN KEY ("tenant_id","office_id","assignment_id") REFERENCES "public"."office_assignments"("tenant_id","office_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_roles" ADD CONSTRAINT "tenant_member_roles_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_roles" ADD CONSTRAINT "tenant_member_roles_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_roles" ADD CONSTRAINT "tenant_member_roles_tenant_membership_fk" FOREIGN KEY ("tenant_id","membership_id") REFERENCES "public"."tenant_memberships"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "office_assignment_roles_uq" ON "office_assignment_roles" USING btree ("tenant_id","assignment_id","role_id");--> statement-breakpoint
CREATE INDEX "office_assignment_roles_assignment_idx" ON "office_assignment_roles" USING btree ("tenant_id","office_id","assignment_id");--> statement-breakpoint
CREATE INDEX "office_assignment_roles_role_id_idx" ON "office_assignment_roles" USING btree ("role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_member_roles_uq" ON "tenant_member_roles" USING btree ("tenant_id","membership_id","role_id");--> statement-breakpoint
CREATE INDEX "tenant_member_roles_membership_idx" ON "tenant_member_roles" USING btree ("tenant_id","membership_id");--> statement-breakpoint
CREATE INDEX "tenant_member_roles_role_id_idx" ON "tenant_member_roles" USING btree ("role_id");