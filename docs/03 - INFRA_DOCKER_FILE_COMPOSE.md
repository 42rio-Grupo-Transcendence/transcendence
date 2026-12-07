# CommonRoom — Dockerfiles e Compose (API + Postgres + Nginx)

**Última atualização:** 23/11/2026  
**Escopo:** Como as imagens são construídas e orquestradas no layout estilo Inception em `infra/`.  
**Operação:** [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) · `Makefile`  
**CI:** [`07 - CI_GITHUB_ACTIONS.md`](07%20-%20CI_GITHUB_ACTIONS.md) (o pipeline **não** faz `docker build` a cada execução)

---

## 1. Arquitetura atual

```text
Host
└── 127.0.0.1:8080 → container nginx
                         ├─ estáticos React
                         └─ /api/* → api:3000 → postgres:5432
```

| Serviço    | Imagem                    | Porta no host |
| ---------- | ------------------------- | ------------- |
| `nginx`    | `commonroom-nginx:dev`    | `8080→80`     |
| `api`      | `commonroom-api:dev`      | nenhuma       |
| `postgres` | `commonroom-postgres:dev` | nenhuma       |

Rede nomeada: `commonroom_net`. Volume: `commonroom_postgres_data`.

---

## 2. Termos

| Termo      | No CommonRoom                                         |
| ---------- | ----------------------------------------------------- |
| Dockerfile | Receita por serviço em `infra/<serviço>/`             |
| Context    | Pasta enviada ao daemon no `docker build`             |
| Imagem     | Artefato tagueado `commonroom-*:dev`                  |
| Compose    | `infra/docker-compose.yaml`                           |
| Makefile   | Atalhos `make up`, `make test`, checks anti-`:latest` |

**Regra Inception aplicada:** um Dockerfile por serviço; imagens construídas pelo projeto (Postgres e Nginx a partir de Alpine; API a partir de Node).

---

## 3. Dockerfile da API — `infra/api/Dockerfile`

- Base: `node:24-bookworm-slim`
- Context de build: **raiz do monorepo** (`.`)
- Copia manifests do workspace → `pnpm install --frozen-lockfile`
- Copia `apps/api` → `prisma generate` (com `DATABASE_URL` fictícia) → `pnpm --filter api build`
- `CMD`: `prisma migrate deploy && exec node dist/main.js`

```bash
docker build -t commonroom-api:dev -f infra/api/Dockerfile .
```

Por que context na raiz: o monorepo precisa de `package.json`, lockfile, workspace e `apps/api`. O arquivo mora em `infra/api/` por organização; o context não precisa ser essa pasta.

---

## 4. Dockerfile do Postgres — `infra/postgres/Dockerfile`

- Base: `alpine:3.20`
- `apk add postgresql postgresql-contrib bash`
- Context: `infra/postgres`
- `ENTRYPOINT`: `tools/entrypoint.sh` (usuário `postgres`)

```bash
docker build -t commonroom-postgres:dev -f infra/postgres/Dockerfile infra/postgres
```

Não usamos mais `image: postgres:17` pronta.

---

## 5. Dockerfile do Nginx — `infra/nginx/Dockerfile`

Multi-stage:

1. **build:** Node 24 + pnpm → `pnpm --filter web build`
2. **runtime:** Alpine 3.20 + `apk add nginx` → copia `dist/` e `infra/nginx/conf/nginx.conf`

```bash
docker build -t commonroom-nginx:dev -f infra/nginx/Dockerfile .
```

Conf em `/etc/nginx/http.d/default.conf`; processo em foreground (`daemon off`).

Detalhes do proxy: [`04 - DOCKER_FRONTEND_NGINX.md`](04%20-%20DOCKER_FRONTEND_NGINX.md).

---

## 6. Compose — `infra/docker-compose.yaml`

Pontos principais:

- `postgres` → build local, healthcheck, volume, sem ports
- `api` → build `infra/api/Dockerfile`, `depends_on: postgres (healthy)`, `DATABASE_URL` com host `postgres`, `JWT_ACCESS_SECRET` / `FRONTEND_ORIGIN` do env
- `nginx` → build `infra/nginx/Dockerfile`, `ports: 127.0.0.1:8080:80`, `depends_on: api`

Env: `infra/.env` (via `env_file` e interpolação `${...}`).

Subida canônica (raiz do repo):

```bash
make up
# equivalente:
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . up -d --build
```

`--project-directory .` faz os paths `context: ./infra/...` e `context: .` resolverem a partir da raiz do repositório.

---

## 7. Validação

```bash
make check          # compose + .env + sem tag :latest nos Dockerfiles
make ps
make test           # postgres + /api/health + nginx -t e GET /
curl -s http://localhost:8080/api/health
```

Esperado: `{"status":"ok","service":"commonroom-api","database":"up"}` (o health consulta o Postgres).

---

## 8. CI vs build local das imagens

A CI (job **Quality**) valida código, migrations e testes. **Não** reconstrói `commonroom-postgres`, `commonroom-api` nem `commonroom-nginx` em todo pipeline — builds de imagem são caros e o time optou por validá-los no fluxo local:

```bash
make build
make up
make test
```

Em PRs que alteram Dockerfiles, Compose ou entrypoints, o autor deve registrar no PR que rodou esses comandos (ver `CONTRIBUTING.md`).

---

## 9. O que mudou em relação à versão antiga

| Antes                                  | Agora                                        |
| -------------------------------------- | -------------------------------------------- |
| `compose.yaml` na raiz                 | `infra/docker-compose.yaml`                  |
| `image: postgres:17`                   | build `infra/postgres`                       |
| Dockerfiles em `apps/api` e `apps/web` | `infra/api`, `infra/nginx`, `infra/postgres` |
| API em `localhost:3001`                | API só na rede interna                       |
| Serviço `web`                          | Serviço `nginx`                              |
| `.env` na raiz                         | `infra/.env`                                 |

---

## Histórico deste documento

| Data              | Mudança                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| (versão anterior) | API+db com portas 3001/5432; Dockerfile em `apps/api`                        |
| 22/11/2026        | Reescrito para o layout `infra/` completo com Nginx como única porta pública |
| 23/11/2026        | Nota: build de imagens fica no fluxo local; CI não rebuilda a cada pipeline  |
| 30/11/2026        | Resposta de `/api/health` inclui `database`                                  |
