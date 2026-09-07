#!/usr/bin/env bash
set -euo pipefail

COMPOSE="docker compose -f docker-compose.e2e.yaml"
MODE="${E2E_SEED_MODE:-compose}"
API="${E2E_API_URL:-http://localhost:8081/api}"
EMAIL="${E2E_USER_EMAIL:-e2e@vantyr.test}"
PASSWORD="${E2E_USER_PASSWORD:-e2e-test-pass-123}"

PW_HASH="${E2E_USER_PW_HASH:-\$2a\$10\$mobAQljXlmLCqJ8G2ulFNeJP4XjviG4YWQ8SJpCilv4B0Hq.Xo7la}"

if [ "$MODE" = "compose" ]; then
  psql_e2e() { $COMPOSE exec -T postgres psql -U eureka -d eureka "$@"; }
else
  psql_e2e() { psql "${E2E_DATABASE_URL:-postgres://eureka:eureka@localhost:5432/eureka}" "$@"; }
fi

if [ "${E2E_SKIP_MIGRATIONS:-0}" != "1" ]; then
  echo "==> Ensuring api-layer schema (idempotent auto-migrator)"
  if [ "$MODE" = "compose" ]; then
    $COMPOSE exec -T postgres sh -c 'until pg_isready -U eureka; do sleep 1; done'
    $COMPOSE exec -T api-layer sh -c '/app/server -run-migrations' >/dev/null 2>&1 || true
    sleep 5
  fi
fi

echo "==> Creating test user $EMAIL"
psql_e2e -v ON_ERROR_STOP=1 -c \
  "INSERT INTO users (full_name, email, password)
   VALUES ('E2E User', '$EMAIL', '$PW_HASH')
   ON CONFLICT (email) DO NOTHING;"

echo "==> Waiting for the API"
until curl -s -o /dev/null "$API/v1/login"; do sleep 2; done

echo "==> Verifying login"
TOKEN=$(curl -sf -X POST "$API/v1/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
[ -n "$TOKEN" ] || { echo "login failed"; exit 1; }

echo "==> Seed complete (test user ready)"
