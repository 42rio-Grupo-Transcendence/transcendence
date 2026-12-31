# CommonRoom — Histórico de Configuração Inicial

**Data da execução original:** 14/10/2026  
**Última atualização deste documento:** 29/12/2026  
**Status:** Monorepo ativo; orquestração Docker em `infra/`  
**Público-alvo:** Integrantes da equipe de desenvolvimento  
**Repositório:** [https://github.com/raqueljacques/CommonRoom](https://github.com/raqueljacques/CommonRoom)

> Para subir o projeto hoje, use [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) e o `Makefile` na raiz.

---

## 1. Contexto (14/10/2026)

No dia **14/10/2026** foi estruturada a base do CommonRoom como **monorepo pnpm**, com backend e frontend locais, antes de banco e Docker.

### Entregue naquele dia

- Workspaces pnpm (`apps/api`, `apps/web`; `packages/*` previsto no workspace).
- Backend **NestJS** em `apps/api` (porta `3000`).
- Frontend **React + Vite + TypeScript** em `apps/web` (porta `5173`).
- Proxy do Vite de `/api` para o NestJS.
- Rota `GET /api/health`.
- Scripts unificados na raiz.
- Commit inicial do monorepo.

Naquela data **não** havia PostgreSQL, Prisma nem Docker Compose.

---

## 2. Ambiente de origem (14/10)

Preparação em **Ubuntu via WSL2**.

| Ferramenta | Versão de referência    | Observação               |
| ---------- | ----------------------- | ------------------------ |
| Node.js    | `v24.22.0`              | via nvm                  |
| pnpm       | `10.34.7`               | `packageManager` na raiz |
| NestJS CLI | scaffold via `pnpm dlx` | CJS + Jest               |
| Vite       | template `react-ts`     |                          |

---

## 3. Estruturação do monorepo (resumo histórico)

1. `pnpm-workspace.yaml` com `apps/*` e `packages/*`.
2. Scaffold Nest em `apps/api` e Vite React-TS em `apps/web`.
3. Scripts na raiz: `dev:api`, `dev:web`, `build`, `test`, `lint`.
4. Healthcheck na API e consumo pelo frontend via proxy.

Detalhes de comandos daquele dia permanecem válidos como histórico de bootstrap; a forma canônica de execução **integrada** passou a ser Docker em `infra/`.

---

## 4. Estado atual (29/12/2026)

Desde a fundação, o repositório evoluiu para:

| Área           | Situação atual                                                                          |
| -------------- | --------------------------------------------------------------------------------------- |
| Monorepo       | `apps/api` + `apps/web`; lockfile pnpm versionado                                       |
| Banco          | PostgreSQL em imagem **própria** Alpine (`infra/postgres`)                              |
| ORM            | Prisma 6 em `apps/api/prisma` (User, Session, Club e ClubMember)                        |
| Orquestração   | `infra/docker-compose.yaml` + `Makefile`                                                |
| Entrada HTTP   | Serviço **`nginx`** (única porta pública `8080`)                                        |
| API no Compose | Sem porta publicada no host; acesso via Nginx `/api`                                    |
| Config runtime | `infra/.env` (modelo: `infra/.env.example`)                                             |
| Auth           | Cadastro/login/sessão (ver `06 - AUTHENTICATION.md`)                                    |
| Clubes         | API E3-F01 (ver `09 - CLUBS.md`) e E3-F02 (ver `10 - CLUB MEMBERS.md`); telas ainda não |

### Árvore relevante hoje

```text
.
├── apps/
│   ├── api/          # NestJS, Prisma, migrations
│   └── web/          # React (código; build na imagem nginx)
├── infra/
│   ├── docker-compose.yaml
│   ├── .env.example
│   ├── api/Dockerfile
│   ├── nginx/
│   └── postgres/
├── Makefile
├── package.json
└── pnpm-workspace.yaml
```

### Como rodar (referência rápida)

```bash
cp infra/.env.example infra/.env   # se ainda não existir
make up
make test
```

Documentação operacional completa: [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md).

---

## 5. Histórico de mudanças deste documento

| Data       | Mudança                                                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| 14/10/2026 | Registro da fundação do monorepo                                                                                           |
| 22/11/2026 | Conteúdo alinhado à infra Inception-style em `infra/`; removidas instruções obsoletas de execução sem Docker Compose atual |
| 28/12/2026 | Schema vigente inclui `Club`; API E3-F01 documentada em `09 - CLUBS.md`                                                    |
| 29/12/2026 | Schema vigente inclui `ClubMember`; API E3-F02 documentada em `10 - CLUB MEMBERS.md`                                       |
