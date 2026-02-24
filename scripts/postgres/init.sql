-- Script de inicialização do PostgreSQL/TimescaleDB para Docker
-- Este script é executado automaticamente quando o banco é criado pela primeira vez

-- Habilitar extensão pgcrypto (necessária para gen_random_bytes usado pelo Drizzle)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Habilitar TimescaleDB (extensão para dados de série temporal)
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Habilitar pgvector (extensão para vetores/embeddings)
CREATE EXTENSION IF NOT EXISTS vector;

-- Streaming replication: usuário e slots (para read replicas)
-- Em produção, altere a senha via REPLICATION_PASSWORD
SET password_encryption = 'scram-sha-256';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'repuser') THEN
    CREATE ROLE repuser WITH REPLICATION PASSWORD 'openmonetis_repl' LOGIN;
    RAISE NOTICE 'Role repuser created for streaming replication';
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_1_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_1_slot', true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_2_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_2_slot', true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_3_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_3_slot', true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_4_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_4_slot', true);
  END IF;
END $$;

DO $$
BEGIN
  RAISE NOTICE 'Extensions pgcrypto, timescaledb, vector enabled. Replication slots ready.';
END $$;
