NAME := commonroom

COMPOSE_FILE ?= infra/docker-compose.yaml
ENV_FILE ?= infra/.env
COMPOSE ?= docker compose
# --project-directory . keeps build contexts relative to the repo root
# (as validated in infra/docker-compose.yaml).
COMPOSE_RUN := $(COMPOSE) -f $(COMPOSE_FILE) --env-file $(ENV_FILE) --project-directory . -p $(NAME)

ifneq (,$(wildcard $(ENV_FILE)))
include $(ENV_FILE)
export
endif

.PHONY: all up down start stop restart build rebuild clean fclean re ps logs check \
	check-compose check-env check-no-latest check-dockerfiles check-image-tags \
	test test-postgres test-api test-nginx seed backup restore

all: up

up: check
	$(COMPOSE_RUN) up -d --build

down: check-compose
	$(COMPOSE_RUN) down

start: check-compose
	$(COMPOSE_RUN) start

stop: check-compose
	$(COMPOSE_RUN) stop

restart: down up

build: check
	$(COMPOSE_RUN) build

rebuild: check
	$(COMPOSE_RUN) up -d --build --force-recreate

clean: check-compose
	$(COMPOSE_RUN) down --remove-orphans

fclean: check-compose
	$(COMPOSE_RUN) down --volumes --remove-orphans --rmi local
	docker image prune -f

re: fclean all

ps: check-compose
	$(COMPOSE_RUN) ps

logs: check-compose
	$(COMPOSE_RUN) logs -f

test: check-compose
	@$(MAKE) test-postgres
	@$(MAKE) test-api
	@$(MAKE) test-nginx

test-postgres: check-compose
	@echo "==> Testing PostgreSQL..."
	@$(COMPOSE_RUN) exec -T postgres \
		pg_isready -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"
	@$(COMPOSE_RUN) exec -T postgres \
		psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" -c 'SELECT 1;' >/dev/null
	@echo "PostgreSQL: OK"

test-api: check-compose
	@echo "==> Testing API health via Nginx..."
	@curl -fsS http://127.0.0.1:8080/api/health | grep -q '"status":"ok"'
	@echo "API: OK"

test-nginx: check-compose
	@echo "==> Testing NGINX..."
	@$(COMPOSE_RUN) exec -T nginx nginx -t
	@curl -fsS -o /dev/null http://127.0.0.1:8080/
	@echo "NGINX: OK"

check: check-compose check-env check-no-latest

check-no-latest: check-dockerfiles check-image-tags

check-dockerfiles:
	@echo "==> Checking for prohibited :latest in Docker/Compose files..."
	@! grep -RInE '(FROM[[:space:]]+[^[:space:]]+:latest|image:[[:space:]]*[^[:space:]]+:latest)' \
		infra/postgres infra/api infra/nginx infra/docker-compose.yaml \
		|| (echo "ERROR: :latest tag found in Dockerfile or compose." && exit 1)
	@echo "No :latest in Dockerfiles or compose — OK"

check-image-tags:
	@echo "==> Checking project images for :latest tag..."
	@bad=$$(docker images --format '{{.Repository}}:{{.Tag}}' \
		| grep -E '^commonroom-' | grep ':latest$$' || true); \
	if [ -n "$$bad" ]; then \
		echo "ERROR: project images tagged as latest:"; \
		echo "$$bad"; \
		exit 1; \
	fi
	@echo "No project images tagged as :latest — OK"

check-compose:
	@test -f $(COMPOSE_FILE) || (echo "Missing $(COMPOSE_FILE)." && exit 1)

check-env:
	@test -f $(ENV_FILE) || (echo "Missing $(ENV_FILE). Copy infra/.env.example to infra/.env and fill the values." && exit 1)

seed: check-compose
	@echo "==> Seeding database..."
	@$(COMPOSE_RUN) exec -T api \
		pnpm --dir /app/apps/api exec prisma db seed
	@echo "Seed: OK"

BACKUP_DIR ?= backups
BACKUP_FILE ?= $(BACKUP_DIR)/commonroom-$(shell date +%Y%m%d-%H%M%S).sql

backup: check-compose check-env
	@mkdir -p $(BACKUP_DIR)
	@echo "==> Dumping database to $(BACKUP_FILE)..."
	@$(COMPOSE_RUN) exec -T postgres \
		pg_dump -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" --clean --if-exists \
		> $(BACKUP_FILE)
	@echo "Backup: $(BACKUP_FILE)"

restore: check-compose check-env
	@test -n "$(FILE)" || (echo 'ERROR: usage: make restore FILE=backups/ficheiro.sql' && exit 1)
	@test -f "$(FILE)" || (echo "ERROR: file not found: $(FILE)" && exit 1)
	@echo "==> Stopping api..."
	@$(COMPOSE_RUN) stop api
	@echo "==> Restoring $(FILE)..."
	@$(COMPOSE_RUN) exec -T postgres \
		psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" \
		< $(FILE)
	@echo "==> Starting api..."
	@$(COMPOSE_RUN) start api
	@echo "Restore: OK"