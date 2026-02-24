-- chart_of_accounts table already exists (created by backend EF migrations)
--> statement-breakpoint
ALTER TABLE "antecipacoes_parcelas" ADD COLUMN IF NOT EXISTS "chart_of_account_id" uuid;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD COLUMN IF NOT EXISTS "chart_of_account_id" uuid;--> statement-breakpoint
ALTER TABLE "orcamentos" ADD COLUMN IF NOT EXISTS "chart_of_account_id" uuid;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_chart_of_account_id_chart_of_accounts_id_fk" FOREIGN KEY ("chart_of_account_id") REFERENCES "public"."chart_of_accounts"("id") ON DELETE set null ON UPDATE cascade;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "lancamentos_chart_of_account_id_idx" ON "lancamentos" USING btree ("chart_of_account_id");