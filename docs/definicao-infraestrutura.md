# EA-F06 — Arquitetura de execução, ambientes e operação

## Objetivo

Definir como o CommonRoom será executado, containerizado, validado e promovido entre ambientes.

## Parent Epic

#1 — [EPIC] EA — Definição de Arquitetura e Stack

## Responsável sugerido

Ana Cabral

## Prioridade

P0 — Critical

## Data de início

2026-09-27

## Data alvo

2026-10-04

## Status desta decisão

**Decisão de arquitetura operacional (EA-F06) — implementada e validada no E0.**  
Local Inception-style + CI (Quality, imagens, Gitleaks, Trivy) + **Publish images** no GHCR (tag = 12 chars do SHA) + **pull homolog** (`make homolog-up`, health `database: up`).  
`GITHUB_TOKEN` com `packages: write`. Smoke homolog numa máquina de desenvolvimento (imagens `linux/amd64`). VPS partilhada e TLS de avaliação **não** bloqueiam o fecho do E0.

---

## 1. Princípios

1. **Um serviço = um Dockerfile** (estilo Inception / subject): `postgres`, `api`, `nginx`.
2. **Única porta pública** na stack local: Nginx em `127.0.0.1:8080`. API e Postgres só na rede Docker interna.
3. **Sem tag `:latest`** em Dockerfiles/Compose do projeto.
4. **Config e secrets fora do Git**: `infra/.env` gitignored; modelo versionado em `infra/.env.example`.
5. **Schema via migrations versionadas** (Prisma): sobe container da API → `prisma migrate deploy` → inicia NestJS.
6. **CI valida código e migrations**; **imagens Docker** são validadas em job dedicado e/ou localmente com `make build` / `make up`.
7. **Promover artefato, não “rebuild surpresa”**: em homolog/release, preferir imagens tagueadas pelo SHA do commit (E0-F04).

---

## 2. Estratégia de containerização

### 2.1 Serviços

| Serviço    | Papel                          | Imagem (local)            | Base de build                           | Porta no host       |
| ---------- | ------------------------------ | ------------------------- | --------------------------------------- | ------------------- |
| `postgres` | Persistência                   | `commonroom-postgres:dev` | Alpine + PostgreSQL (imagem do projeto) | nenhuma             |
| `api`      | NestJS + Prisma                | `commonroom-api:dev`      | `node:24-bookworm-slim`                 | nenhuma             |
| `nginx`    | Estáticos React + proxy `/api` | `commonroom-nginx:dev`    | multi-stage Node build + Alpine/nginx   | `127.0.0.1:8080→80` |

Rede: `commonroom_net` (bridge).  
Volume: `commonroom_postgres_data` (dados do Postgres).

### 2.2 Contextos de build

| Serviço  | Dockerfile                  | Context                |
| -------- | --------------------------- | ---------------------- |
| Postgres | `infra/postgres/Dockerfile` | `infra/postgres`       |
| API      | `infra/api/Dockerfile`      | raiz do monorepo (`.`) |
| Nginx    | `infra/nginx/Dockerfile`    | raiz do monorepo (`.`) |

A API e o Nginx precisam do monorepo pnpm (`package.json`, lockfile, workspaces). O Postgres é autocontido em `infra/postgres` (entrypoint custom).

### 2.3 Arranque da API

No container da API:

1. Aguardar Postgres healthy (`depends_on` + healthcheck).
2. `prisma migrate deploy` (aplica o que falta).
3. `node dist/main.js`.

Falhas de migration **impedem** a API de subir.

### 2.4 Healthchecks

- **Postgres:** `pg_isready` no Compose.
- **API (readiness mínimo):** `GET /api/health` — consulta o banco; responde ok com `database: up` ou 503 se o DB estiver down.
- **Nginx:** validação local via `nginx -t` e HTTP em `/` (`make test`).

Evolução desejada (E0-F07): separar **liveness** (processo vivo) de **readiness** (pronto para tráfego, incluindo DB).

### 2.5 Política de restart

`restart: unless-stopped` nos três serviços no Compose local.

---

## 3. Estrutura do Docker Compose

**Arquivo canônico:** `infra/docker-compose.yaml`  
**Orquestração:** sempre a partir da **raiz do repo**:

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . -p commonroom <cmd>
```

Atalho: `Makefile` (`make up`, `make down`, `make test`, `make seed`, `make backup`, `make restore`, `make homolog-up`, …).

### 3.1 Diagrama lógico

```text
Host
└── http://127.0.0.1:8080
        └── nginx
              ├── /*     → estáticos (React build)
              └── /api/* → api:3000 → postgres:5432
```

### 3.2 Regras

- Não publicar porta do Postgres no host por padrão (avaliação/Inception: banco interno).
- Não publicar porta da API; acesso só via Nginx.
- Credenciais via `env_file: ./infra/.env` + interpolação no Compose.
- `FRONTEND_ORIGIN` no ambiente Docker = origem do browser (`http://localhost:8080`).

---

## 4. Ambientes necessários

| Ambiente                | Propósito                                              | Como sobe hoje                                                                                         | Estado                          |
| ----------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------- |
| **local / dev**         | Desenvolvimento e demo no laptop                       | `make up` + `infra/.env` (imagens `:dev`)                                                              | **Operacional**                 |
| **CI**                  | Validação automática em PR/push                        | GitHub Actions: Quality, Vuln scan (Trivy), Secret scan (Gitleaks), Docker images, Publish images      | **Operacional**                 |
| **homolog**             | Pull de artefatos GHCR (SHA) sem rebuild local         | `infra/docker-compose.homolog.yaml` + `infra/.env.homolog` + `make homolog-up`                         | **Operacional** (smoke no laptop; VPS partilhada opcional) |
| **release / avaliação** | Entrega estável para correção 42                       | Mesmo ritual de homolog com SHA promovido manualmente (sem rebuild ad hoc); TLS/VPS se o subject exigir | **Definido** (promoção manual; host de avaliação conforme correção) |

### 4.1 Papéis das branches (trabalho)

| Branch                    | Papel                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `main`                    | Estável; integração via PR; **sem push direto**                                                |
| `homolog`                 | Linha que também dispara CI + **Publish images** no GHCR (tag = 12 chars do SHA)               |
| `feat/*`, `fix/*`, `e0-*` | Trabalho curto por task                                                                        |

Regra: **branch ≠ ambiente**. A branch `homolog` publica artefatos; o ambiente homolog sobe com `make homolog-up` (ou o mesmo Compose numa VPS).

---

## 5. Estratégia de CI (validação)

**Workflow:** `.github/workflows/ci.yml`  
**Doc:** `docs/07 - CI_GITHUB_ACTIONS.md`

### 5.1 Gatilhos

- Push e Pull Request para `main` e `homolog`.

### 5.2 Job `Quality`

1. Checkout  
2. pnpm `10.34.7` + Node `24`  
3. `pnpm install --frozen-lockfile`  
4. `pnpm format:check`  
5. `pnpm lint`  
6. `prisma generate`  
7. `pnpm typecheck`  
8. `prisma migrate deploy` em Postgres de serviço (`postgres:16-alpine`, credenciais `ci`)  
9. `pnpm build`  
10. `pnpm test`  
11. Auth e2e no mesmo Postgres (`auth.db.e2e-spec.ts`)

O Postgres da CI **não** é a imagem `infra/postgres`; serve para provar migrations (e e2e de auth) em banco vazio de forma rápida.

### 5.3 Jobs paralelos / seguintes

| Job              | Quando                         | O que faz                                                                 |
| ---------------- | ------------------------------ | ------------------------------------------------------------------------- |
| `Vuln scan`      | PR/push                        | Trivy filesystem (CRITICAL/HIGH); `.trivyignore`                          |
| `Secret scan`    | PR/push                        | Gitleaks no histórico (imagem `gitleaks:v8.24.0`)                         |
| `Docker images`  | após `Quality`                 | Build das três imagens `:ci` **sem** push ao registry                     |
| `Publish images` | push em `main` / `homolog`     | Build + push GHCR com tag = 12 chars do SHA (`packages: write`)           |

Em pull request, **Publish images** fica *Skipped* (esperado).

### 5.4 O que a CI não substitui

- Smoke completo da stack Compose (`make up` / `make homolog-up` + health)
- `make seed`
- Validação visual / multi-user no browser

PRs que alteram `infra/` devem evidenciar `make build` / `make up` / `make test` no corpo do PR (`CONTRIBUTING.md`).

### 5.5 Proteção de `main`

Configuração no GitHub (Settings / ruleset), não no YAML:

1. Exigir Pull Request  
2. Exigir ≥ 1 aprovação  
3. Exigir status check **Quality**  
4. Bloquear push direto  

---

## 6. Estratégia de CD / deploy e promoção

### 6.1 Estado atual

- **Deploy local:** `make up` (build + compose, tags `:dev`).
- **Publish GHCR:** job `Publish images`; `needs: quality`; só push `main`/`homolog`; tag = 12 chars do SHA. **Validado** (`packages: write` + `docker push`).
- **CD / pull:** `infra/docker-compose.homolog.yaml` + `make homolog-up`. **Validado** (pull SHA + health `database: up`). Host VPS continua opcional (mesmo ritual).

### 6.2 Fluxo (E0-F04 + E0-F05)

```text
PR → CI Quality (+ Vuln/Secret scan; build imagens)
  → merge em main (e/ou push em homolog)
  → Publish images no GHCR (tag = 12 chars do SHA)
  → deploy homolog: make homolog-up (pull das imagens tagueadas)
  → smoke (GET /api/health → database: up)
  → promoção manual para release/avaliação (mesmo SHA/digest)
```

### 6.3 Regras de promoção

1. Só promover **artefato já validado** pela CI (idealmente o mesmo digest).
2. Homologação sobe com o SHA publicado (atualizar `IMAGE_TAG` em `infra/.env.homolog`).
3. Release/avaliação é **manual** e registra o SHA promovido.
4. Falha no smoke **bloqueia** promoção.
5. Rollback = redeploy da tag/SHA anterior compatível + restore de backup se a falha for de dados.

### 6.4 Destino de homologação / release (decisão)

| Opção                              | Papel neste projeto                                                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| Registry GHCR + Compose homolog    | **Escolhido** — artefatos `commonroom-{postgres,api,nginx}:<sha>`                   |
| Máquina de desenvolvimento         | Smoke / homolog no laptop com `make homolog-up`                                     |
| VM/VPS com o mesmo Compose         | **Opcional** — host partilhado; reutiliza `.env.homolog` / `make homolog-up`        |
| TLS / host de avaliação 42         | Fora do bloqueio do E0; aplicar quando a correção exigir                            |

**Decisão fechada:** GHCR + Compose de homolog a puxar tags por SHA. VPS partilhada e TLS de avaliação não são pré-requisito para fechar EA-F06 / E0.

---

## 7. Secrets e variáveis de ambiente

### 7.1 Fontes

| Arquivo / lugar         | Versionado? | Uso                                     |
| ----------------------- | ----------- | --------------------------------------- |
| `infra/.env.example`    | Sim         | Modelo                                  |
| `infra/.env`            | **Não**     | Compose local                           |
| `apps/api/.env.example` | Sim         | API no host (dev sem Docker completo)   |
| `apps/api/.env`         | **Não**     | Dev local da API                        |
| `infra/.env.homolog.example` | Sim    | Modelo pull GHCR (`GHCR_PREFIX`, `IMAGE_TAG`) |
| `infra/.env.homolog`    | **Não**     | Homolog nesta máquina                   |
| GitHub Actions secrets  | N/A         | `GITHUB_TOKEN` no job Publish           |
| CI job `env`            | No YAML     | Só credenciais descartáveis (`ci`/`ci`) |

### 7.2 Variáveis obrigatórias (Compose / runtime API)

| Variável            | Função                                                                |
| ------------------- | --------------------------------------------------------------------- |
| `POSTGRES_USER`     | Usuário do banco                                                      |
| `POSTGRES_PASSWORD` | Senha do banco                                                        |
| `POSTGRES_DB`       | Nome do database                                                      |
| `JWT_ACCESS_SECRET` | Assinatura do access token                                            |
| `FRONTEND_ORIGIN`   | Origin permitida (guard CSRF/Origin); Docker: `http://localhost:8080` |
| `DATABASE_URL`      | Montada no Compose para a API (`…@postgres:5432…`)                    |
| `GHCR_PREFIX`       | Homolog: `ghcr.io/<owner>/<repo>` minúsculas, sem `/` no fim          |
| `IMAGE_TAG`         | Homolog: 12 chars do SHA publicado                                    |

### 7.3 Regras

- Nunca commitar `.env` reais.
- Credenciais **diferentes** por ambiente (local ≠ homolog ≠ release).
- `make seed` e reset de banco **não** rodam automaticamente em homolog/release.
- Migrations destrutivas exigem procedimento explícito (backup → migrate → smoke); ver E0-F06/F07.
- Segredos de registry/deploy só via GitHub Secrets / secret manager do host.

---

## 8. Backup, restore e recuperação (operação mínima)

Já disponível no `Makefile`:

- `make backup` → `pg_dump` no container → `backups/*.sql` (gitignored)
- `make restore FILE=backups/….sql` → para a API, restaura, sobe a API

Backup/restore no Makefile cobre o laptop. Runbook de rollback e retenção de dumps num VPS só quando existir host partilhado.

---

## 9. Como validar (checklist operacional)

### Local

```bash
cp infra/.env.example infra/.env   # preencher valores
make up
make test
make seed                          # opcional / demo
```

Acesso: `http://localhost:8080` · Health: `http://localhost:8080/api/health`

### Antes de push / PR

```bash
pnpm format:check
pnpm lint
# ou atalhos do Makefile (format-check / prepush), se disponíveis
```

### Homolog (pull GHCR)

```bash
cp infra/.env.homolog.example infra/.env.homolog   # GHCR_PREFIX + IMAGE_TAG (12 chars do SHA)
make homolog-up
# smoke: GET http://127.0.0.1:8080/api/health → database: up
```

### CI

PR para `main`/`homolog` deve ficar verde em **Quality**, **Vuln scan** e **Secret scan**. Em push para essas branches, **Publish images** deve publicar as três imagens no GHCR.

---

## 10. Riscos e dependências operacionais

| Risco / dependência                   | Impacto                                               | Mitigação                                                         |
| ------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| Homologação só no laptop              | Sem VPS partilhada ainda                              | `make homolog-up` no mesmo ritual; VPS opcional                   |
| Registry / tags por SHA               | Mitigado: GHCR + pull validados                       | Publish só `main`/`homolog`                                       |
| Branch protection                     | Mitigado: ruleset em `main`                           | Manter PR + review + Quality                                      |
| CI Postgres ≠ imagem `infra/postgres` | Drift entre migrate na CI e runtime Inception         | Manter job `Docker images` + `make up` em PRs de infra            |
| Seed/credenciais reutilizadas         | Contaminação de “prod-like”                           | Secrets por ambiente; seed só local/demo                          |
| Migration quebrada no startup         | API não sobe                                          | CI `migrate deploy` + backup antes de migrate em homolog          |
| Volume apagado (`down -v` / `fclean`) | Perda de dados locais                                 | Documentar; preferir `make backup` antes                          |
| Dependência do épico EA incompleto    | Decisões de TLS/proxy/hosting ainda abertas           | Registrar pendências com dono; não bloquear local/CI já definidos |

**Dependências:** EA (stack e topologia) no nível necessário; implementação fina em **E0-F01…F07**.

---

## Subtasks

- [x] Definir estratégia de containerização
- [x] Definir estrutura inicial do Docker Compose
- [x] Definir estratégia de CI
- [x] Definir estratégia de CD/deploy _(Publish GHCR + `make homolog-up`)_
- [x] Definir ambientes necessários
- [x] Definir destino de homologação/release _(GHCR + Compose homolog; VPS opcional)_
- [x] Definir estratégia inicial de secrets e variáveis de ambiente
- [x] Registrar riscos e dependências operacionais

## Critérios de aceite

- [x] Estratégia de Docker definida
- [x] Ambientes necessários definidos
- [x] Fluxo de CI/CD descrito _(CI atual + Publish GHCR + homolog-up)_
- [x] Estratégia de secrets/configuração documentada
- [x] Material pronto para consolidação no documento de arquitetura

## Referências no repositório

- `infra/docker-compose.yaml`
- `infra/docker-compose.homolog.yaml`
- `infra/postgres|api|nginx/Dockerfile`
- `Makefile`
- `infra/.env.example`
- `infra/.env.homolog.example`
- `.github/workflows/ci.yml`
- `.trivyignore`
- `.gitleaks.toml`
- `docs/GUIA_DE_INICIALIZAÇÃO.md`
- `docs/03 - INFRA_DOCKER_FILE_COMPOSE.md`
- `docs/07 - CI_GITHUB_ACTIONS.md`
- `CONTRIBUTING.md`

## Próximos passos (fora do escopo desta task EA-F06)

1. Branch protection em `main` — feito (manter ruleset).
2. E0-F04 — GHCR `packages: write` + `docker push` — feito.
3. E0-F05 — pull SHA + smoke health — feito no laptop; VPS partilhada opcional.
4. E0-F07 — backup/restore no Makefile; runbook de rollback remoto se houver VPS.
5. TLS / host de avaliação 42 — quando a correção exigir.

**EA-F06:** documentação alinhada ao repositório — **pronta para fechar**.  
Épico **E0** no repositório: **pronto** (VPS/TLS não bloqueiam).
