# CommonRoom — Guia de inicialização

> **Fonte da verdade** para subir o projeto. A orquestração vigente está em `infra/`.  
> **Última atualização:** 06/12/2026  
> Contribuição: [`CONTRIBUTING.md`](../CONTRIBUTING.md) · CI: [`07 - CI_GITHUB_ACTIONS.md`](07%20-%20CI_GITHUB_ACTIONS.md)

## 1. Visão geral da arquitetura

```text
Navegador
    |
    | http://localhost:8080
    v
Nginx (serviço nginx, porta interna 80)
    |  ├── /        -> arquivos compilados do React
    |  └── /api/*   -> proxy reverso
    v
NestJS (serviço api, porta interna 3000)
    |
    | Prisma
    v
PostgreSQL (serviço postgres, porta interna 5432)
```

O Nginx é a **única porta pública**. A API e o Postgres ficam só na rede Docker interna.

Dentro da rede Compose:

- a API alcança o banco pelo hostname **`postgres`** (nome do serviço), não por `localhost`;
- o Nginx encaminha `/api` para **`api:3000`**.

### Estrutura principal

```text
.
├── apps/
│   ├── api/                 # NestJS, Prisma, migrations, seed
│   └── web/                 # React (código; build na imagem nginx)
├── infra/
│   ├── docker-compose.yaml
│   ├── .env.example
│   ├── api/Dockerfile
│   ├── nginx/
│   │   ├── Dockerfile
│   │   └── conf/nginx.conf
│   └── postgres/
│       ├── Dockerfile
│       ├── .dockerignore
│       └── tools/entrypoint.sh
├── .github/                 # PR/Issue templates, CODEOWNERS, workflows
├── docs/                    # Guias (inclui CI em 07 - CI_GITHUB_ACTIONS.md)
├── CONTRIBUTING.md
├── Makefile
├── package.json
├── pnpm-lock.yaml
└── pnpm-workspace.yaml
```

---

## 2. Pré-requisitos

### Para executar com Docker (recomendado)

- Git.
- Docker Engine ou Docker Desktop com o plugin **Docker Compose v2** (`docker compose`).
- Docker em execução e permissão para usar o comando `docker`.
- Porta local **8080** disponível.

Verifique a instalação:

```bash
git --version
docker --version
docker compose version
docker info
```

> **Windows + WSL2:** execute os comandos no terminal Linux do WSL com a integração do Docker habilitada.

### Para desenvolvimento fora dos containers

Além do Docker, instale **Node.js 24** (versão pinada em `.nvmrc`) e **pnpm 10.34.7** (versão em `packageManager`). O Corepack pode gerenciar o pnpm:

```bash
node --version
corepack enable
pnpm --version
```

---

## 3. Instalação e primeira execução

### Passo 1 — Clonar o repositório

```bash
git clone https://github.com/raqueljacques/CommonRoom.git
cd CommonRoom
```

> Trabalhe sempre na **raiz** do repositório (onde estão `Makefile` e `infra/`).

### Passo 2 — Criar o arquivo de ambiente

```bash
cp infra/.env.example infra/.env
```

Edite `infra/.env`:

```dotenv
POSTGRES_USER=commonroom
POSTGRES_PASSWORD=coloque_uma_senha_local_forte_aqui
POSTGRES_DB=commonroom
JWT_ACCESS_SECRET=substitua_por_um_segredo_aleatorio
FRONTEND_ORIGIN=http://localhost:8080
```

- **Não versione `infra/.env`**: ele é ignorado pelo Git.
- `infra/.env.example` é o modelo versionado.
- Prefira senha sem `@`, `#`, `/`, `?` e `%` (o Compose monta a `DATABASE_URL` com a senha).
- `JWT_ACCESS_SECRET` é **obrigatório**: a API não sobe sem ele.

### Passo 3 — Subir os serviços

Com Makefile (recomendado):

```bash
make up
```

Equivalente direto:

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . up -d --build
```

O Compose inicia:

1. **`postgres`**: imagem Alpine construída em `infra/postgres`, volume persistente.
2. **`api`**: NestJS; espera o banco saudável, roda `prisma migrate deploy` e sobe a API.
3. **`nginx`**: serve o React e faz proxy de `/api` → `api:3000`.

### Passo 4 — Verificar

```bash
make ps
make logs
```

Os containers `commonroom-postgres`, `commonroom-api` e `commonroom-nginx` devem estar em execução; o Postgres deve ficar `healthy`.

### Passo 5 — Seed de usuários de demonstração (opcional, recomendado)

As migrations sobem com a API; os **dados** de demo não. Com a stack no ar:

```bash
make seed
```

Contas (plaintext só no seed; hash Argon2id no banco):

| username | email                    | password        |
| -------- | ------------------------ | --------------- |
| `admin`  | `admin@commonroom.local` | `AdminPass123!` |
| `demo`   | `demo@commonroom.local`  | `DemoPass1234!` |

Detalhes e troubleshooting: [`02 - INFRA_DOCKER_POSTGRES_PRISMA.md`](02%20-%20INFRA_DOCKER_POSTGRES_PRISMA.md).

Se alterou o ficheiro de seed e o container já existia: `make rebuild` e depois `make seed` de novo.

### Passo 6 — Acessar e testar

**http://localhost:8080**

```bash
curl -s http://localhost:8080/api/health
```

Resposta esperada:

```json
{ "status": "ok", "service": "commonroom-api", "database": "up" }
```

O health faz `SELECT 1` no Postgres. Se o banco estiver inacessível, a API responde **503** com `"status": "error"` e `"database": "down"` (já não é só “o processo Nest está vivo”).

Login com usuário do seed (envie `Origin` igual a `FRONTEND_ORIGIN`):

```bash
curl -s -X POST http://127.0.0.1:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:8080' \
  -d '{"email":"admin@commonroom.local","password":"AdminPass123!"}'
```

Esperado: `200` com `{ "user": { ... } }` e cookies `access_token` / `refresh_token`.

Ou smoke da infra:

```bash
make test
```

---

## 4. Banco de dados (acesso externo)

Por padrão o Postgres **não publica** a porta `5432` no host (estilo Inception). A API fala com ele só pela rede Docker.

### Opção A — `exec` no container (sem expor porta)

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . \
  exec -T postgres psql -U commonroom -d commonroom -c '\dt'
```

### Opção B — Expor porta só para debug (opcional)

Se precisar de DBeaver/TablePlus, adicione temporariamente ao serviço `postgres` em `infra/docker-compose.yaml`:

```yaml
ports:
  - '127.0.0.1:5432:5432'
```

| Campo    | Valor                                        |
| -------- | -------------------------------------------- |
| Host     | `127.0.0.1`                                  |
| Porta    | `5432`                                       |
| Database | valor de `POSTGRES_DB`                       |
| User     | valor de `POSTGRES_USER`                     |
| Password | valor de `POSTGRES_PASSWORD` em `infra/.env` |

Isso é um desvio consciente; não é o desenho padrão de avaliação.

---

## 5. Comandos úteis

Lista completa no terminal:

```bash
make help
```

| Objetivo                         | Makefile                                   | Compose (raiz do repo)                                         |
| -------------------------------- | ------------------------------------------ | -------------------------------------------------------------- |
| Ajuda dos alvos                  | `make help`                                | —                                                              |
| Subir com build                  | `make up`                                  | `... up -d --build`                                            |
| Seed (users demo)                | `make seed`                                | `... exec -T api pnpm --dir /app/apps/api exec prisma db seed` |
| Backup lógico (`pg_dump`)        | `make backup`                              | ver secção 7.1                                                 |
| Restore (destrutivo)             | `make restore FILE=backups/….sql`          | ver secção 7.1                                                 |
| Parar e remover containers       | `make down`                                | `... down`                                                     |
| Ver estado                       | `make ps`                                  | `... ps`                                                       |
| Logs                             | `make logs`                                | `... logs -f`                                                  |
| Smoke tests                      | `make test`                                | —                                                              |
| Rebuild forçado                  | `make rebuild`                             | `... up -d --build --force-recreate`                           |
| Limpar containers/rede           | `make clean`                               | `... down --remove-orphans`                                    |
| Limpar + volumes + imagens proj. | `make fclean`                              | cuidado: apaga dados                                           |
| Recriar do zero                  | `make re`                                  | `fclean` + `up`                                                |
| Homolog (pull SHA, sem build)    | `make homolog-up` / `down` / `ps` / `seed` | `infra/docker-compose.homolog.yaml`                            |
| O prefixo Compose completo é:    |

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory .
```

**Atenção:** `make fclean` / `down --volumes` remove o volume `commonroom_postgres_data` e **apaga os dados do banco**.

---

## 6. CI (GitHub Actions)

Workflow: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) — jobs **Quality**, **Vuln scan**, **Secret scan**, **Docker images** e **Publish images**.

Em todo PR/push para `main` ou `homolog` a CI corre **Quality** (lockfile, format, lint, generate, **typecheck**, **migrate deploy** num Postgres de serviço, build, testes unitários, **e2e de auth, de clubes e de membros** no mesmo Postgres) e, em paralelo, **Secret scan** (Gitleaks no histórico; config `.gitleaks.toml`) e **Vuln scan** (Trivy filesystem). O job **Docker images** constrói as três imagens no runner **sem** as enviar ao registry.

Em **push** para `main` ou `homolog` (depois do Quality), **Publish images** envia `commonroom-{postgres,api,nginx}` para o GHCR com tag = 12 caracteres do SHA do commit. **Não** corre em pull request (Skipped é esperado). O `make up` local continua a usar imagens `:dev`. O `GITHUB_TOKEN` da org já tem `packages: write`; o primeiro push (ensaio em `feat/infra`, tag `27ff2e83daad`) foi validado. Detalhes: [`07 - CI_GITHUB_ACTIONS.md`](07%20-%20CI_GITHUB_ACTIONS.md).

Antes de abrir PR que mexe em `infra/`, rode localmente:

```bash
make build   # ou make up / make rebuild
make test
```

### 6.1 Homologação (pull GHCR)

Ficheiros: `infra/docker-compose.homolog.yaml`, `infra/.env.homolog.example` → copiar para `infra/.env.homolog` (não versionado).

Este Compose **não** tem `build:`: usa `ghcr.io/<owner>/<repo>/commonroom-{postgres,api,nginx}:<IMAGE_TAG>`.  
`IMAGE_TAG` são os **12 primeiros caracteres do SHA** do commit em que o job **Publish images** correu (push em `main` ou `homolog`, não o PR). Actualiza o valor no `.env.homolog` **da máquina** quando quiseres promover um SHA novo.

`GHCR_PREFIX` só em **minúsculas** e **sem** `/` no fim (ex.: `ghcr.io/42rio-grupo-transcendence/transcendence`).

Packages **privados:** `docker login ghcr.io` com PAT (`read:packages` + SSO da org se pedido). **Não** coloques o PAT no `.env.homolog`. Packages públicos: pull anónimo.

```bash
cp infra/.env.homolog.example infra/.env.homolog
# editar GHCR_PREFIX, IMAGE_TAG, senhas, FRONTEND_ORIGIN

# Não em paralelo com make up (porta 8080).
make down
make homolog-up
make homolog-ps
curl -sS http://localhost:8080/api/health
make homolog-seed   # primeira vez neste volume
```

Volume e rede são **separados** do local (`commonroom_homolog_*`).

**Estado:** Publish no GHCR e `make homolog-up` + health (`database: up`) validados numa máquina de desenvolvimento (imagens `linux/amd64`; no Mac ARM o Docker avisa e emula). VPS partilhada continua opcional; o bind `127.0.0.1:8080` só aceita localhost. Na VPS: `FRONTEND_ORIGIN` = URL do browser.

---

## 7. Banco, migrations e seed do Prisma

Ao iniciar o container da API:

```bash
pnpm exec prisma migrate deploy && exec node dist/main.js
```

As migrations versionadas em `apps/api/prisma/migrations` são aplicadas antes do NestJS. Na primeira subida via Compose não é necessário rodar migrate na mão.

O seed (`apps/api/prisma/seed.ts`) **não** entra nesse start. Depois da stack saudável:

```bash
make seed
```

### 7.1 Backup e restore

O volume Docker (`commonroom_postgres_data`) **persiste** dados entre `make down` / `make up`. **Não** é um backup: `make fclean` apaga o volume.

Backup lógico (`pg_dump` **dentro** do container postgres; a porta 5432 não está no host):

```bash
make backup
# opcional, nome fixo:
make backup BACKUP_FILE=backups/antes-da-demo.sql
```

Os ficheiros ficam em `backups/` (pasta gitignored; não versione dumps).

Restore (reconstitui o snapshot do `.sql`; **destrutivo** para o estado atual). Pára a API, corre `psql`, volta a subir a API:

```bash
make restore FILE=backups/commonroom-AAAAMMDD-HHMMSS.sql
```

`FILE=` é obrigatório — não confundir com `BACKUP_FILE` (destino do dump).

> A senha do Postgres é definida na **primeira** inicialização do volume. Mudar `POSTGRES_PASSWORD` depois não altera sozinha a senha de um volume já existente.

### 7.2 Ritual antes de migration destrutiva

Uma migration **destrutiva** é qualquer SQL que pode apagar ou reescrever dados (por exemplo `DROP TABLE` / `DROP COLUMN`, `NOT NULL` em coluna com nulos, mudança de tipo sem conversão). As pastas em `apps/api/prisma/migrations` no Git são o **histórico do schema**, não um backup dos dados. A CI (`migrate deploy` num Postgres **vazio**) também **não** prova que os dados desta máquina sobrevivem ao `ALTER`.

**Não faça:** editar o SQL de uma migration já em `main`; `prisma migrate reset` ou `make fclean` em volume com dados que importam, só “para testar”.

**Faça, nesta ordem:**

1. Stack no ar e dump **antes** de gerar SQL novo:

```bash
make up          # se ainda não estiver no ar
make backup
ls -lh backups/  # anote o caminho do .sql
```

2. Altere `apps/api/prisma/schema.prisma`. Depois **crie** a migration (gera SQL + aplica no banco de **dev**). O `migrate dev` precisa de `DATABASE_URL` a alcançar o Postgres (no Compose padrão a porta `5432` **não** está no host — use a opção B da secção 4, ou o fluxo combinado pela equipe):

```bash
pnpm --filter api exec prisma migrate dev --name descricao_curta
```

3. **Leia** o ficheiro gerado:

```text
apps/api/prisma/migrations/<timestamp>_descricao_curta/migration.sql
```

Se houver `DROP` / `ALTER` perigoso, confirme que o dump do passo 1 existe.

4. Suba a API com a imagem nova (o `CMD` corre `migrate deploy` nos outros ambientes a partir deste SQL commitado):

```bash
make rebuild
```

5. No Pull Request: marque “Mexe em Prisma / migrations” e descreva como testou. Commita a pasta **completa** da migration.

**Se a migration correr mal** e quiser voltar aos dados de antes:

```bash
make restore FILE=backups/o-ficheiro-anotado-no-passo-1.sql
```

Padrão preferido no time: **expandir** (coluna/tabela nova) → migrar código/dados → **contrair** (remover o antigo num PR seguinte), em vez de um único DROP que parte a API antiga.

---

## 8. Desenvolvimento local com pnpm

Para hot-reload de API/web no host, com o banco ainda no Docker, é preciso **publicar temporariamente** a porta do Postgres (seção 4, opção B) ou usar outro fluxo acordado pela equipe.

### Instalar dependências

```bash
corepack enable
pnpm install --frozen-lockfile
```

### Configurar a API local

```bash
cp apps/api/.env.example apps/api/.env
```

Ajuste `DATABASE_URL` (host `localhost` se a porta estiver publicada), `JWT_ACCESS_SECRET` e `FRONTEND_ORIGIN` (ex.: `http://localhost:5173`).

```bash
pnpm --filter api exec prisma generate
pnpm --filter api exec prisma migrate deploy
pnpm dev:api   # terminal 1
pnpm dev:web   # terminal 2
```

Evite misturar `make up` (api+nginx) com `pnpm dev:*` nos mesmos endereços sem necessidade.

| Comando        | O que faz                      |
| -------------- | ------------------------------ |
| `pnpm dev:api` | NestJS em modo desenvolvimento |
| `pnpm dev:web` | Vite em modo desenvolvimento   |
| `pnpm build`   | Build dos pacotes              |
| `pnpm test`    | Testes                         |
| `pnpm lint`    | Linters                        |

---

## 9. Solução de problemas

### Falta `infra/.env`

```bash
cp infra/.env.example infra/.env
# edite POSTGRES_* e JWT_ACCESS_SECRET
make check-env
```

### Porta 8080 em uso

Pare o processo/container que ocupa `8080` ou altere o mapeamento do serviço `nginx` no Compose.

### API não inicia

```bash
make logs
# ou:
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . logs --tail=100 api
```

Confira `JWT_ACCESS_SECRET`, health do Postgres e falhas de `migrate deploy`. Com `NODE_ENV=production` a API emite uma linha JSON por log; localmente o formato Nest padrão.

### Frontend abre, mas `/api/health` falha

```bash
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . logs --tail=100 nginx
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . logs --tail=100 api
curl -i http://localhost:8080/api/health
```

`502` costuma indicar API ainda subindo ou fora do ar.  
`503` com `"database":"down"` indica API no ar mas Postgres inacessível (ou a query de health falhou).

### `localhost:3000` / `localhost:5432` não respondem

Esperado no desenho padrão: essas portas **não** são publicadas. Use `http://localhost:8080`.

### Mudei a senha no `.env` e a conexão falhou

A senha do volume persistente não muda sozinha. Alinhe credenciais ou, só se aceitar perder dados, `make fclean` e suba de novo.

### Login / POST retorna `403` com `Origin required`

O `OriginGuard` exige header `Origin` igual a `FRONTEND_ORIGIN` (no Compose: `http://localhost:8080`) em métodos que modificam dados. Em `curl`, envie `-H 'Origin: http://localhost:8080'`. Ver [`06 - AUTHENTICATION.md`](06%20-%20AUTHENTICATION.md).
