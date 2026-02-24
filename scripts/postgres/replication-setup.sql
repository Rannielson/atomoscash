-- Script para configurar replicação em banco EXISTENTE
-- Execute: psql $DATABASE_URL -f scripts/postgres/replication-setup.sql
-- Para pg_hba.conf: adicione manualmente "host replication repuser 0.0.0.0/0 scram-sha-256"
-- e reinicie o container: docker compose restart db

SET password_encryption = 'scram-sha-256';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'repuser') THEN
    CREATE ROLE repuser WITH REPLICATION PASSWORD 'openmonetis_repl' LOGIN;
    RAISE NOTICE 'Role repuser created';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_1_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_1_slot', true);
    RAISE NOTICE 'Slot replica_1_slot created';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_2_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_2_slot', true);
    RAISE NOTICE 'Slot replica_2_slot created';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_3_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_3_slot', true);
    RAISE NOTICE 'Slot replica_3_slot created';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica_4_slot') THEN
    PERFORM pg_create_physical_replication_slot('replica_4_slot', true);
    RAISE NOTICE 'Slot replica_4_slot created';
  END IF;
END $$;
