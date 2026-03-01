.PHONY: db-up db-down db-reset db-shell db-migrate db-seed db-test-postgis install dev-api dev-web test typecheck lint

# ─── Database ──────────────────────────────────────────────────────────────────

db-up:
	docker compose up -d
	@echo "Waiting for PostgreSQL to be ready..."
	@docker compose exec db sh -c "until pg_isready -U postgres -d pendataan_wp; do sleep 1; done"
	@echo "PostgreSQL is ready."

db-down:
	docker compose down

db-reset:
	docker compose down -v
	docker compose up -d
	@echo "Waiting for PostgreSQL to be ready..."
	@docker compose exec db sh -c "until pg_isready -U postgres -d pendataan_wp; do sleep 1; done"
	@echo "Database reset complete."

db-shell:
	docker exec -it pendataan-wp-db psql -U postgres -d pendataan_wp

db-migrate:
	cd db && bunx drizzle-kit push

db-seed:
	cd db && bun run seeds/index.ts

db-test-postgis:
	docker exec pendataan-wp-db psql -U postgres -d pendataan_wp -c "SELECT postgis_version();"

# ─── Development ───────────────────────────────────────────────────────────────

install:
	bun install

dev-api:
	bun run dev --filter=apps/api

dev-web:
	bun run dev --filter=apps/web

# ─── Quality ───────────────────────────────────────────────────────────────────

test:
	cd apps/api && bun test

typecheck:
	cd apps/api && bunx tsc --noEmit
	cd apps/web && bunx tsc --noEmit

lint:
	bun run lint --filter=*
