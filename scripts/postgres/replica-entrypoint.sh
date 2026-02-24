#!/bin/bash
# Entrypoint para container de réplica TimescaleDB
# Executa pg_basebackup na primeira vez, depois inicia postgres em modo standby
# Roda como root para poder escrever no volume; chown antes de iniciar postgres
set -e

PGDATA="${PGDATA:-/var/lib/postgresql/data}"
PRIMARY_HOST="${PRIMARY_HOST:-db}"
REPLICA_SLOT="${REPLICA_SLOT:-replica_1_slot}"

if [ ! -f "$PGDATA/standby.signal" ]; then
  echo "Aguardando primary em $PRIMARY_HOST..."
  while true; do
    # Limpar dados parciais de tentativas anteriores
    if [ -d "$PGDATA" ] && [ "$(ls -A $PGDATA 2>/dev/null)" ]; then
      echo "Removendo dados parciais de backup anterior..."
      rm -rf "$PGDATA"/*
    fi
    if PGPASSWORD="${REPLICATION_PASSWORD:-openmonetis_repl}" pg_basebackup \
      -h "$PRIMARY_HOST" \
      -D "$PGDATA" \
      -R \
      --slot="$REPLICA_SLOT" \
      -U repuser \
      -X stream \
      --checkpoint=fast; then
      break
    fi
    echo "Falhou. Tentando novamente em 5s..."
    sleep 5
  done
  chown -R postgres:postgres "$PGDATA"
  chmod 0700 "$PGDATA"
  echo "Base backup concluído. Iniciando réplica..."
fi

exec gosu postgres postgres
