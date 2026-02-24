#!/bin/bash
# Configura replicação em banco PostgreSQL JÁ EXISTENTE
# Use quando o banco já tem dados (init scripts não rodam novamente)
# Requer: .env com DATABASE_URL, container db rodando
# Execute: pnpm db:setup-replication  (carrega .env automaticamente)

set -e
cd "$(dirname "$0")/../.."

# Carregar .env
if [ -f .env ]; then
  set -a
  source .env 2>/dev/null || true
  set +a
fi

echo "=== Setup replicação para banco existente ==="

# 1. Executar SQL (repuser + slots)
echo "1. Criando repuser e slots..."
if [ -z "$DATABASE_URL" ]; then
  echo "Erro: DATABASE_URL não definido. Configure no .env"
  exit 1
fi
psql "${DATABASE_URL}" -f scripts/postgres/replication-setup.sql

# 2. Adicionar linha ao pg_hba.conf no container
echo "2. Adicionando regra ao pg_hba.conf..."
CONTAINER="${CONTAINER:-openmonetis_postgres}"
docker exec -i "$CONTAINER" bash -c 'grep -q "replication repuser" /var/lib/postgresql/data/pg_hba.conf || echo "host replication repuser 0.0.0.0/0 scram-sha-256" >> /var/lib/postgresql/data/pg_hba.conf'
docker exec -i "$CONTAINER" psql -U openmonetis -d openmonetis_db -c "SELECT pg_reload_conf();" 2>/dev/null || true

echo "✅ Replicação configurada. Reinicie o container db para aplicar wal_level e max_wal_senders."
echo "   docker compose restart db"
echo "   Em seguida: docker compose up -d db-replica"
