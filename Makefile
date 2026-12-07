# CommonRoom — atalhos Docker Compose (estilo Inception)
#
# Uso:  make help     lista os alvos
#       make up       sobe a stack (alvo padrão via `all`)
#
# O Compose corre sempre a partir da raiz do repositório
# (--project-directory .) para os contextos de build em infra/ baterem.
# Credenciais: infra/.env (nunca versionado). Ver infra/.env.example.

NAME := commonroom

COMPOSE_FILE ?= infra/docker-compose.yaml
ENV_FILE ?= infra/.env
COMPOSE ?= docker compose
COMPOSE_RUN := $(COMPOSE) -f $(COMPOSE_FILE) --env-file $(ENV_FILE) --project-directory . -p $(NAME)

# Exporta POSTGRES_* (e o resto do .env) para os recipes (pg_dump, psql, etc.)
ifneq (,$(wildcard $(ENV_FILE)))
include $(ENV_FILE)
export
endif

.PHONY: help all up down start stop restart build rebuild clean fclean re ps logs check \
	check-compose check-env check-no-latest check-dockerfiles check-image-tags \
	test test-postgres test-api test-nginx seed backup restore format format-check \
	prepush homolog-up homolog-down homolog-ps homolog-seed 

help: ## Mostra esta ajuda
	@echo "CommonRoom — make <alvo>"
	@echo ""
	@awk 'BEGIN {FS = ":.*##"} /^[a-zA-Z0-9_-]+:.*##/ {printf "  %-16s %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo ""
	@echo "Backup:  make backup"
	@echo "         make backup BACKUP_FILE=backups/nome.sql"
	@echo "Restore: make restore FILE=backups/ficheiro.sql   (obrigatório FILE=)"
	@echo "Dumps ficam em backups/ (gitignored). Restore é destrutivo e pára a API durante o psql."
	@echo ""
	@echo "Homolog (pull GHCR, sem build): make homolog-up"
	@echo "  IMAGE_TAG no infra/.env.homolog = 12 chars do SHA do job Publish"
	@echo "  Não misturar com make up (mesma porta 8080)."
	@echo "  Package privado: docker login ghcr.io (PAT read:packages). Não pôr o PAT no .env."

all: up ## Igual a make up

# --- ciclo de vida da stack -------------------------------------------------

up: check ## Sobe postgres + api + nginx (build se preciso)
	$(COMPOSE_RUN) up -d --build

down: check-compose ## Para e remove containers; mantém o volume do banco
	$(COMPOSE_RUN) down

start: check-compose ## Arranca containers já criados (sem rebuild)
	$(COMPOSE_RUN) start

stop: check-compose ## Pára containers; não remove
	$(COMPOSE_RUN) stop

restart: down up ## down + up

build: check ## Constrói as imagens sem subir
	$(COMPOSE_RUN) build

rebuild: check ## Recria containers com --build --force-recreate
	$(COMPOSE_RUN) up -d --build --force-recreate

clean: check-compose ## down + remove órfãos (volume permanece)
	$(COMPOSE_RUN) down --remove-orphans

# Apaga volume commonroom_postgres_data — perda de dados do Postgres.
fclean: check-compose ## down + volumes + imagens locais do projeto
	$(COMPOSE_RUN) down --volumes --remove-orphans --rmi local
	docker image prune -f

re: fclean all ## fclean + up (stack do zero)

ps: check-compose ## Estado dos containers
	$(COMPOSE_RUN) ps

logs: check-compose ## Logs em follow (Ctrl+C para sair)
	$(COMPOSE_RUN) logs -f

# --- smoke tests ------------------------------------------------------------

test: check-compose ## Postgres + /api/health + nginx
	@$(MAKE) test-postgres
	@$(MAKE) test-api
	@$(MAKE) test-nginx

test-postgres: check-compose ## pg_isready + SELECT 1
	@echo "==> Testing PostgreSQL..."
	@$(COMPOSE_RUN) exec -T postgres \
		pg_isready -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"
	@$(COMPOSE_RUN) exec -T postgres \
		psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" -c 'SELECT 1;' >/dev/null
	@echo "PostgreSQL: OK"

# Health da API consulta o banco (database: up). GET não exige Origin.
test-api: check-compose ## GET /api/health via Nginx (status ok)
	@echo "==> Testing API health via Nginx..."
	@curl -fsS http://127.0.0.1:8080/api/health | grep -q '"status":"ok"'
	@echo "API: OK"

test-nginx: check-compose ## nginx -t + GET /
	@echo "==> Testing NGINX..."
	@$(COMPOSE_RUN) exec -T nginx nginx -t
	@curl -fsS -o /dev/null http://127.0.0.1:8080/
	@echo "NGINX: OK"

# --- higiene Inception (:latest proibido) ------------------------------------

check: check-compose check-env check-no-latest ## Compose + .env + sem tag :latest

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

# --- dados ------------------------------------------------------------------

# Seed não corre no start da API. Código do seed está na imagem → rebuild se mudar seed.ts.
seed: check-compose ## Utilizadores de demo (idempotente; stack no ar)
	@echo "==> Seeding database..."
	@$(COMPOSE_RUN) exec -T api \
		pnpm --dir /app/apps/api exec prisma db seed
	@echo "Seed: OK"

# Backup lógico via pg_dump no container (5432 não está no host).
# BACKUP_FILE: destino. Por omissão, timestamp em backups/.
BACKUP_DIR ?= backups
BACKUP_FILE ?= $(BACKUP_DIR)/commonroom-$(shell date +%Y%m%d-%H%M%S).sql

backup: check-compose check-env ## Dump SQL em backups/ (ou BACKUP_FILE=...)
	@mkdir -p $(BACKUP_DIR)
	@echo "==> Dumping database to $(BACKUP_FILE)..."
	@$(COMPOSE_RUN) exec -T postgres \
		pg_dump -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" --clean --if-exists \
		> $(BACKUP_FILE)
	@echo "Backup: $(BACKUP_FILE)"

# FILE= é o snapshot a repor (não usar BACKUP_FILE: o timestamp seria outro).
restore: check-compose check-env ## Repõe dump: make restore FILE=backups/xxx.sql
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

format: ## Aplica Prettier em todo o repo
	@echo "==> Formatting..."
	@pnpm format
	@echo "Format: OK"

format-check: ## Só verifica (não altera arquivos) — igual à CI
	@echo "==> Checking format..."
	@pnpm format:check
	@echo "Format check: OK"

# Qualidade local antes do push (ajuste ao que a CI exige)
prepush: format-check ## Gates antes do git push
	@echo "==> Lint..."
	@pnpm lint
	@echo "Prepush: OK"

HOMOLOG_COMPOSE := infra/docker-compose.homolog.yaml
HOMOLOG_ENV ?= infra/.env.homolog
COMPOSE_HOMOLOG := $(COMPOSE) -f $(HOMOLOG_COMPOSE) --env-file $(HOMOLOG_ENV) --project-directory . -p commonroom-homolog

homolog-up: ## Homolog: pull GHCR (IMAGE_TAG no .env.homolog)
	@test -f $(HOMOLOG_ENV) || (echo "Missing $(HOMOLOG_ENV). Copy infra/.env.homolog.example" && exit 1)
	$(COMPOSE_HOMOLOG) up -d

homolog-down: ## Homolog: pára stack homolog (volume homolog permanece)
	$(COMPOSE_HOMOLOG) down

homolog-ps: ## Homolog: estado
	$(COMPOSE_HOMOLOG) ps

homolog-seed: ## Homolog: seed no volume commonroom-homolog
	@$(COMPOSE_HOMOLOG) exec -T api \
		pnpm --dir /app/apps/api exec prisma db seed
	@echo "Homolog seed: OK"