#!/usr/bin/env tsx
/**
 * Executa a migração dos centros de custo (tabela cost_centers + coluna cost_center_id em lancamentos).
 * Use quando db:migrate falhar por histórico desatualizado.
 * Uso: pnpm tsx scripts/run-cost-centers-migration.ts
 */

import { config } from "dotenv";
import { Pool } from "pg";

const MIGRATION_SQL = `
-- Criar tabela cost_centers (se não existir)
CREATE TABLE IF NOT EXISTS "cost_centers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"alert_threshold" numeric(12, 2),
	"company_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

-- Adicionar coluna cost_center_id em lancamentos (se não existir)
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = 'public' AND table_name = 'lancamentos' AND column_name = 'cost_center_id'
	) THEN
		ALTER TABLE "lancamentos" ADD COLUMN "cost_center_id" uuid;
	END IF;
END $$;

-- Foreign key cost_centers -> companies (se não existir)
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM information_schema.table_constraints
		WHERE constraint_name = 'cost_centers_company_id_companies_id_fk'
	) THEN
		ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_company_id_companies_id_fk"
		FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;

-- Índice cost_centers (se não existir)
CREATE INDEX IF NOT EXISTS "cost_centers_company_id_idx" ON "cost_centers" USING btree ("company_id");

-- Foreign key lancamentos -> cost_centers (se não existir)
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM information_schema.table_constraints
		WHERE constraint_name = 'lancamentos_cost_center_id_cost_centers_id_fk'
	) THEN
		ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_cost_center_id_cost_centers_id_fk"
		FOREIGN KEY ("cost_center_id") REFERENCES "public"."cost_centers"("id") ON DELETE set null ON UPDATE cascade;
	END IF;
END $$;

-- Índice lancamentos cost_center_id (se não existir)
CREATE INDEX IF NOT EXISTS "lancamentos_cost_center_id_idx" ON "lancamentos" USING btree ("cost_center_id");
`;

config();

async function main() {
	const { DATABASE_URL } = process.env;
	if (!DATABASE_URL) {
		console.error("ERRO: DATABASE_URL não definida.");
		process.exit(1);
	}

	const pool = new Pool({ connectionString: DATABASE_URL });
	try {
		await pool.query(MIGRATION_SQL);
		console.log("✓ Migração dos centros de custo executada com sucesso.");
	} catch (err) {
		console.error("Erro na migração:", err);
		process.exit(1);
	} finally {
		await pool.end();
	}
}

main();
