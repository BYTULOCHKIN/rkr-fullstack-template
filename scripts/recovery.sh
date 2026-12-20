#!/usr/bin/env bash
set -euo pipefail
# Run only against isolated local fixtures. A unique project owns the volumes.
export COMPOSE_PROJECT_NAME="rkrcheck${RANDOM}${RANDOM}"
export POSTGRES_PASSWORD="$(openssl rand -hex 24)"
export DATABASE_URL="postgres://postgres:$POSTGRES_PASSWORD@127.0.0.1:5434/rkr"
export BETTER_AUTH_SECRET="$(openssl rand -hex 32)"
verify() { docker compose -f compose.yaml -f compose.verify.yaml "$@"; }
trap 'verify down -v' EXIT
docker compose up --wait --wait-timeout 90
npm run db:migrate
npm run db:seed
docker compose exec -T db pg_dump -U postgres -Fc rkr > "$RUNNER_TEMP/backup.dump"
docker compose exec -T db createdb -U postgres restored
docker compose exec -T db pg_restore -U postgres --exit-on-error -d restored < "$RUNNER_TEMP/backup.dump"
test "$(docker compose exec -T db psql -U postgres -d restored -Atc 'select count(*) from roles')" = 2

verify up -d --wait --wait-timeout 120
curl --fail --retry 4 --retry-connrefused http://127.0.0.1:18080/api/health/ready
curl --fail http://127.0.0.1:18080/projects | grep -q 'id="root"'
verify stop --timeout 20 api
test "$(docker inspect -f '{{.State.ExitCode}}' "$(verify ps -aq api)")" != 137
