CREATE TABLE "veiculos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"placa" text NOT NULL,
	"chassi" text,
	"codigo_veiculo" text,
	"ano_modelo" text,
	"modelo" text,
	"marca" text,
	"nome_associado" text,
	"cpf" text,
	"cidade" text,
	"estado" text,
	"codigo_fipe" text,
	"valor_fipe" numeric(12, 2),
	"data_contrato" date,
	"descricao_situacao" text,
	"codigo_voluntario" text,
	"nome_voluntario" text,
	"codigo_cooperativa" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lancamentos" ADD COLUMN "placa_ou_chassi" text;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD COLUMN "veiculo_id" uuid;--> statement-breakpoint
ALTER TABLE "veiculos" ADD CONSTRAINT "veiculos_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "veiculos_company_placa_idx" ON "veiculos" USING btree ("company_id","placa");--> statement-breakpoint
CREATE INDEX "veiculos_company_id_idx" ON "veiculos" USING btree ("company_id");--> statement-breakpoint
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_veiculo_id_veiculos_id_fk" FOREIGN KEY ("veiculo_id") REFERENCES "public"."veiculos"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "lancamentos_veiculo_id_idx" ON "lancamentos" USING btree ("veiculo_id");