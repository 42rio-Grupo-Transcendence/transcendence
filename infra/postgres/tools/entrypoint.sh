#!/bin/bash
set -euo pipefail

DATA_DIR="/var/lib/postgresql/data"
PG_BIN="/usr/bin"

: "${POSTGRES_USER:?POSTGRES_USER is required}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"
: "${POSTGRES_DB:?POSTGRES_DB is required}"

# Primeira subida: volume vazio → cria o cluster
if [ ! -s "$DATA_DIR/PG_VERSION" ]; then
  echo "[postgres] Initializing database cluster..."
  ${PG_BIN}/initdb -D "$DATA_DIR"

  # Sobe temporariamente só em socket local para configurar
  ${PG_BIN}/pg_ctl -D "$DATA_DIR" -o "-c listen_addresses=''" -w start

  # Usuário e banco a partir do ambiente
  ${PG_BIN}/psql -v ON_ERROR_STOP=1 --username=postgres <<-EOSQL
    ALTER USER postgres PASSWORD '${POSTGRES_PASSWORD}';
    DO \$\$
    BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${POSTGRES_USER}') THEN
        CREATE ROLE ${POSTGRES_USER} LOGIN PASSWORD '${POSTGRES_PASSWORD}';
      END IF;
    END
    \$\$;
    SELECT 'CREATE DATABASE ${POSTGRES_DB} OWNER ${POSTGRES_USER}'
    WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '${POSTGRES_DB}')\gexec
EOSQL

  ${PG_BIN}/pg_ctl -D "$DATA_DIR" -m fast -w stop
  echo "[postgres] Cluster initialized."
fi

# Aceitar conexões da rede Docker (outros containers)
# listen_addresses='*' + pg_hba.conf
if ! grep -q "listen_addresses" "$DATA_DIR/postgresql.conf"; then
  echo "listen_addresses = '*'" >> "$DATA_DIR/postgresql.conf"
else
  sed -i "s/^#\?listen_addresses.*/listen_addresses = '*'/" "$DATA_DIR/postgresql.conf"
fi

# Autenticação por senha na rede interna
if ! grep -q "0.0.0.0/0" "$DATA_DIR/pg_hba.conf"; then
  echo "host all all 0.0.0.0/0 scram-sha-256" >> "$DATA_DIR/pg_hba.conf"
fi

echo "[postgres] Starting server..."
exec ${PG_BIN}/postgres -D "$DATA_DIR"