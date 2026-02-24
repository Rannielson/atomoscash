#!/bin/bash
# Adiciona regra para repuser (streaming replication)
# Executado em docker-entrypoint-initdb.d/ - roda apenas na primeira criação do banco
set -e
echo "host replication repuser 0.0.0.0/0 scram-sha-256" >> "${PGDATA:-/var/lib/postgresql/data}/pg_hba.conf"
echo "pg_hba.conf: regra de replicação adicionada"
