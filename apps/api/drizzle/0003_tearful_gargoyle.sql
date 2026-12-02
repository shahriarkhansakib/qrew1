ALTER TABLE "tenant_invitations" DROP CONSTRAINT "tenant_invitations_role_id_roles_id_fk";
--> statement-breakpoint
ALTER TABLE "tenant_invitations" DROP CONSTRAINT "tenant_invitations_office_role_id_roles_id_fk";
--> statement-breakpoint
ALTER TABLE "tenant_invitations" ALTER COLUMN "role_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_invitations" ADD CONSTRAINT "tenant_invitations_office_role_id_roles_id_fk" FOREIGN KEY ("office_role_id") REFERENCES "public"."roles"("id") ON DELETE set null ON UPDATE no action;