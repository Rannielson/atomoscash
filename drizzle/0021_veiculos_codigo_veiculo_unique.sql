-- Índice único para usar codigo_veiculo (da Hinova) como identificador do veículo por empresa
-- Permite buscar/relacionar por codigo_veiculo em vez de placa
CREATE UNIQUE INDEX "veiculos_company_codigo_veiculo_idx" ON "veiculos" USING btree ("company_id","codigo_veiculo") WHERE "codigo_veiculo" IS NOT NULL;
