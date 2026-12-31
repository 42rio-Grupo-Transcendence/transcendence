# CommonRoom — PostgreSQL, Prisma e rede Docker

**Última atualização:** 29/12/2026  
**Objetivo:** Descrever a camada de banco no desenho atual (imagem Postgres própria + Prisma + Compose em `infra/`).  
**Operação do dia a dia:** [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md)

---

## 1. Visão geral

```text
Navegador → http://localhost:8080 → nginx
                                      └─ /api/* → api:3000
                                                    │
                                                    │ DATABASE_URL
                                                    │ host = postgres
                                                    ▼
                                              postgres:5432
                                                    │
                                              volume postgres_data
```

| Componente                        | Papel                                                                  |
| --------------------------------- | ---------------------------------------------------------------------- |
| Serviço Compose `postgres`        | Banco; build a partir de `infra/postgres` (Alpine + pacote postgresql) |
| Serviço Compose `api`             | NestJS + Prisma; aplica migrations no start                            |
| Volume `commonroom_postgres_data` | Persistência do data directory                                         |
| Prisma                            | Schema, migrations versionadas, client tipado                          |

O Postgres **não publica** `5432` no host por padrão. A API usa o hostname DNS **`postgres`** na rede `commonroom_net`.

Versão efetiva do servidor: a do pacote Alpine 3.20 (na validação local: **PostgreSQL 16.x**), não a imagem oficial `postgres:17`.

---

## 2. Pré-requisitos

- Docker Engine + Compose v2
- `infra/.env` criado a partir de `infra/.env.example`
- Porta **8080** livre (entrada via Nginx)

```bash
docker --version
docker compose version
make check-env
```

---

## 3. Arquivos de infraestrutura do banco

```text
infra/
├── docker-compose.yaml          # serviço postgres + volume + healthcheck
├── .env.example                 # POSTGRES_USER / PASSWORD / DB (+ JWT, FRONTEND_ORIGIN)
└── postgres/
    ├── Dockerfile               # Alpine + postgresql + entrypoint
    ├── .dockerignore
    └── tools/
        └── entrypoint.sh        # initdb na 1ª subida + start em foreground
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts                  # usuários de demo (Argon2id, idempotente)
│   └── migrations/              # histórico SQL
└── prisma.config.ts             # schema, migrations.path, migrations.seed
```

---

## 4. Serviço `postgres` no Compose

Trecho relevante de `infra/docker-compose.yaml`:

- `build.context: ./infra/postgres` (com `--project-directory .` no Makefile)
- `image: commonroom-postgres:dev`
- variáveis `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- volume em `/var/lib/postgresql/data`
- healthcheck com `pg_isready`
- rede `commonroom`
- **sem** `ports:` no host

### Entrypoint

`infra/postgres/tools/entrypoint.sh`:

1. Exige as três variáveis `POSTGRES_*`.
2. Se não existir `PG_VERSION` no data dir → `initdb`, cria role/database, ajusta `listen_addresses` e `pg_hba`.
3. Se o volume já tiver cluster → só sobe o servidor (`exec postgres -D ...`).

Assim o volume **persiste** dados entre `make down` / `make up`. Persistência local **não** substitui backup: `make fclean` apaga o volume.

---

## 5. Variáveis de ambiente

| Arquivo              | Uso                                                                         |
| -------------------- | --------------------------------------------------------------------------- |
| `infra/.env`         | Compose + containers (`POSTGRES_*`, `JWT_ACCESS_SECRET`, `FRONTEND_ORIGIN`) |
| `infra/.env.example` | Modelo versionado                                                           |
| `apps/api/.env`      | Opcional: API rodando **no host** (fora do Compose)                         |

No Compose, a API recebe:

```text
DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}
```

Evite caracteres `@ # / ? %` na senha sem encoding na URL.

---

## 6. Prisma

### Schema atual (`apps/api/prisma/schema.prisma`)

Modelos atuais: **`User`** (username, email, passwordHash), **`Session`** (refreshTokenHash, expiresAt, revokedAt), **`Club`** (slug, privacy, ownerId, rules) e **`ClubMember`** (role, status, joinedAt).

### Comandos (raiz do monorepo)

```bash
pnpm --filter api exec prisma validate
pnpm --filter api exec prisma migrate status
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma generate
pnpm --filter api exec prisma migrate dev --name descricao   # só em dev, cria migration nova
```

No container da API, o start já executa `prisma migrate deploy` (ver `05 - PRISMA_MIGRATIONS.md`).  
O **seed não** roda no start — é um passo explícito (`make seed`).

### Seeds

Script: `apps/api/prisma/seed.ts`.

- Senhas hasheadas com **Argon2id** (mesmo parâmetro do registro em `AuthService`).
- `upsert` por `email` → idempotente (pode rodar várias vezes).
- Comando Prisma em `prisma.config.ts` → `migrations.seed` (e espelho legado em `package.json#prisma.seed`).

| username | email                    | password (plaintext só no seed) |
| -------- | ------------------------ | ------------------------------- |
| `admin`  | `admin@commonroom.local` | `AdminPass123!`                 |
| `demo`   | `demo@commonroom.local`  | `DemoPass1234!`                 |

```bash
make seed
```

Equivalente:

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . \
  exec -T api pnpm --dir /app/apps/api exec prisma db seed
```

**Importante:** o código do seed está **dentro da imagem** `api`. Depois de criar ou alterar `seed.ts` / config Prisma, faça `make rebuild` (ou `make up` com rebuild) antes de `make seed`.

Smoke de login (o `OriginGuard` exige `Origin` alinhado a `FRONTEND_ORIGIN`, tipicamente `http://localhost:8080`):

```bash
curl -s -X POST http://127.0.0.1:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:8080' \
  -d '{"email":"admin@commonroom.local","password":"AdminPass123!"}'
```

---

## 7. Operação

```bash
make help               # lista alvos
make up                 # sobe postgres + api + nginx
make seed               # popula users de demo (após stack no ar)
make backup             # pg_dump → backups/*.sql (gitignored)
make restore FILE=backups/ficheiro.sql
make test-postgres      # pg_isready + SELECT 1
make logs               # logs de todos
make down               # para containers; mantém volume
```

### Volume vs backup

|                           | Volume `commonroom_postgres_data`    | `make backup` (`pg_dump`)           |
| ------------------------- | ------------------------------------ | ----------------------------------- |
| O que é                   | Data directory do Postgres no Docker | Ficheiro SQL no host                |
| Sobrevive a `make down`   | Sim                                  | Sim (está em `backups/`)            |
| Sobrevive a `make fclean` | **Não**                              | Sim, se copiares o `.sql` para fora |
| Porta 5432 no host        | Não (dump via `exec` no container)   | —                                   |

O restore é destrutivo: o dump gerado com `--clean` dá `DROP`/`CREATE`. O alvo `make restore` pára a API durante o `psql`.

### Health da API e o banco

`GET /api/health` (via Nginx, sem `Origin`) corre `SELECT 1` no Postgres:

- `200` — `{ "status": "ok", "service": "commonroom-api", "database": "up" }`
- `503` — `{ "status": "error", "service": "commonroom-api", "database": "down" }` se a query falhar

Isto é readiness mínimo (processo + BD), não só liveness do Nest.

Acesso `psql` **sem** publicar porta:

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . \
  exec -T postgres psql -U commonroom -d commonroom -c '\dt'
```

---

## 8. Troubleshooting

| Sintoma                                        | O que verificar                                                                                     |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| API: `Can't reach database server at postgres` | Rede Compose; nome do serviço; Postgres healthy (`make ps`)                                         |
| Senha inválida após mudar `.env`               | Volume antigo mantém a senha da 1ª init; alinhar credenciais ou aceitar `make fclean` (apaga dados) |
| `make seed` não acha o script / seed antigo    | Imagem `api` desatualizada → `make rebuild` e seed de novo                                          |
| Login seed retorna `403 Origin required`       | Enviar header `Origin` igual a `FRONTEND_ORIGIN` (ver guia / `06 - AUTHENTICATION.md`)              |
| `/api/health` com `503` / `database: down`     | Postgres parado, unhealthy, ou `DATABASE_URL`; ver `make ps` e logs da API                          |
| Restore sem `FILE=`                            | Uso: `make restore FILE=backups/ficheiro.sql`                                                       |
| Precisa de DBeaver                             | Expor `5432` só temporariamente no Compose (desvio; ver guia)                                       |

---

## Histórico deste documento

| Data              | Mudança                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| (versão anterior) | Compose com `image: postgres:17` e porta `5432` no host                                           |
| 22/11/2026        | Reescrito para Postgres Alpine em `infra/postgres`, hostname `postgres`, sem porta pública padrão |
| 22/11/2026        | Seed idempotente (`prisma/seed.ts`, `make seed`), contas demo e smoke de login com `Origin`       |
| 30/11/2026        | Backup/restore (`make backup` / `make restore FILE=`), volume ≠ dump; health com `database`       |
| 29/12/2026        | Schema vigente inclui `ClubMember`                                                                |
