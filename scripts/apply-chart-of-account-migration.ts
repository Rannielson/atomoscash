/**
 * Aplica a migration 0018 (chart_of_account_id) diretamente no banco.
 * Use quando db:migrate ou db:push falharem.
 *
 * pnpm tsx scripts/apply-chart-of-account-migration.ts
 */
import { config } from "dotenv";

config();
config({ path: ".env.local" }); // override com local

import { Pool } from "pg";

const SQL = `
ALTER TABLE "antecipacoes_parcelas" ADD COLUMN IF NOT EXISTS "chart_of_account_id" uuid;
ALTER TABLE "lancamentos" ADD COLUMN IF NOT EXISTS "chart_of_account_id" uuid;
ALTER TABLE "orcamentos" ADD COLUMN IF NOT EXISTS "chart_of_account_id" uuid;
`;

const FK_SQL = `
DO $$ BEGIN
  ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_chart_of_account_id_chart_of_accounts_id_fk" FOREIGN KEY ("chart_of_account_id") REFERENCES "public"."chart_of_accounts"("id") ON DELETE set null ON UPDATE cascade;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
`;

const IDX_SQL = `
CREATE INDEX IF NOT EXISTS "lancamentos_chart_of_account_id_idx" ON "lancamentos" USING btree ("chart_of_account_id");
`;

async function main() {
	const url = process.env.DATABASE_URL;
	if (!url) {
		console.error("DATABASE_URL não definida");
		process.exit(1);
	}

	const pool = new Pool({ connectionString: url });
	const client = await pool.connect();

	try {
		console.log("Aplicando migration chart_of_account_id...");
		await client.query(SQL);
		console.log("Colunas adicionadas.");
		await client.query(FK_SQL);
		console.log("FK adicionada.");
		await client.query(IDX_SQL);
		console.log("Índice criado.");
		console.log("Migration aplicada com sucesso.");
	} catch (err) {
		console.error("Erro:", err);
		process.exit(1);
	} finally {
		client.release();
		await pool.end();
	}
}

main();
