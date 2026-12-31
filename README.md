_This project has been created as part of the 42 curriculum by anacpp._

# CommonRoom — ft_transcendence

> **Status:** Product implementation in progress (E0 done; E1 auth in place; E2-F01 catalog API; E3-F01 clubs API; E3-F02 members API)  
> **Project:** ft_transcendence  
> **Product:** CommonRoom  
> **Repository:** `anacpp/transcendence`

> [!NOTE]
> This is the initial README. Team GitHub logins, final architecture, technical stack, contribution ownership, and implemented modules will be updated as the project progresses. Before evaluation, the first line must list every team member login exactly as required by the subject.

## Description

**CommonRoom** is a social platform for discovering, following, and discussing books, movies, series, and anime in groups.

The product is organized around **clubs** and **consumption cycles** rather than around a simple media catalog. Users can discover a title, join a club, follow their progress, participate in discussions protected against spoilers, vote on what the group should consume next, chat in real time, review titles, and eventually receive personalized recommendations.

### Product goal

Create a coherent multi-user social experience that connects:

`Discover → Join → Cycle → Progress → Discuss → Review → Recommend`

### Key planned features

- User registration, login, profiles, avatars, and friendships
- Unified catalog for books, movies, series, and anime
- Advanced search for media, clubs, and users
- Clubs with members, roles, rules, and privacy modes
- Consumption cycles with dates, checkpoints, polls, and history
- Progress tracking for different media types
- Spoiler-aware discussions controlled by server-side authorization
- Reviews, ratings, comments, likes, and activity feed
- Real-time chat, presence, poll updates, and notifications
- Personalized recommendation system using machine learning
- PWA support
- Persistent gamification
- AI-assisted content moderation

## Current Project Phase

The engineering foundation (**E0**) is in place. Product work has started: authentication (part of **E1**), the unified catalog API (**E2-F01**), the clubs API (**E3-F01**) and club members and roles (**E3-F02**).

Já em funcionamento:

- Um Dockerfile por serviço em `infra/`: `postgres`, `api`, `nginx`
- Docker Compose com rede interna; Nginx é a única porta publicada (`8080`)
- `Makefile` com `help` / `up` / `down` / `test` / `seed` / `backup` / `restore` / checks
- Config em `infra/.env` (modelo: `infra/.env.example`)
- Seed Prisma idempotente (`make seed`): usuários de demo e catálogo local com os quatro tipos
- Backup/restore lógico (`make backup`, `make restore FILE=…`; dumps em `backups/`, gitignored)
- `GET /api/health` consulta o Postgres (`database: up` ou 503 se down)
- Contribuição: [`CONTRIBUTING.md`](CONTRIBUTING.md), templates de PR/Issue (`task` e `bug`), `CODEOWNERS`
- Node 24 pinado em `.nvmrc`
- Contratos partilhados: `packages/contracts` (`AuthUser`; `Club`, `ClubCard`, `ClubMember`, `CreateClubData`, `UpdateClubData`; `MediaDetail`, `MediaType`, `ProgressUnit`, `ExternalSource`)
- Autenticação: cadastro, login, refresh, logout e sessão (cookies HttpOnly). Detalhes: [`docs/06 - AUTHENTICATION.md`](docs/06%20-%20AUTHENTICATION.md)
- Catálogo (E2-F01, API): `Media` + `MediaMetadata`, seed local e `GET /api/media/:id`. Detalhes: [`docs/11 - MEDIA CATALOG.md`](docs/11%20-%20MEDIA%20CATALOG.md)
- Clubes (E3-F01, API): `POST/GET/PATCH/DELETE /api/clubs`. Detalhes: [`docs/09 - CLUBS.md`](docs/09%20-%20CLUBS.md)
- Membros e papéis (E3-F02, API): join, pedidos, convites, saída, remoção e papéis `OWNER`/`MODERATOR`/`MEMBER`. Detalhes: [`docs/10 - CLUB MEMBERS.md`](docs/10%20-%20CLUB%20MEMBERS.md)
- CI: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — **Quality** (typecheck, migrate, testes, e2e auth, clubes, membros e catálogo com Postgres); **Vuln scan** (Trivy fs); **Secret scan** (Gitleaks); **Docker images**; **Publish images** para GHCR (`commonroom-{postgres,api,nginx}:<sha>`), só em push para `main`/`homolog` após Quality. Detalhes: [`docs/07 - CI_GITHUB_ACTIONS.md`](docs/07%20-%20CI_GITHUB_ACTIONS.md).
- Homolog: `infra/docker-compose.homolog.yaml` + `make homolog-up` (pull por SHA, sem build). Publish e smoke (health) validados.

Épico **E0** (fundação de engenharia no repo + GHCR + pull homolog): pronto. VPS partilhada e TLS de avaliação ficam fora deste fecho.

E2-F01 cobre a API do catálogo unificado. E3-F01 e E3-F02 cobrem a API de clubes, membros e papéis. Telas, busca, importação externa, ciclos e enquetes ainda não entram neste fecho.

Guia local: [`docs/GUIA_DE_INICIALIZAÇÃO.md`](docs/GUIA_DE_INICIALIZAÇÃO.md).  
Como contribuir: [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Team Information

| Member         | GitHub login | Initial responsibility         | Responsibilities                                                                                             |
| -------------- | ------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Ana Carla      | `anacpp`     | Product / Project organization | Product definition, backlog organization, GitHub Project, documentation consolidation and product validation |
| Raquel Jacques | TBD          | Architecture                   | General architecture, languages, technologies and major technical decisions                                  |
| Júlio          | TBD          | Data / Integrations            | Database, entities, relationships, costs and external integrations                                           |
| Ana Cabral     | TBD          | Infrastructure / DevOps        | Docker, CI/CD, deployment and infrastructure strategy                                                        |
| João           | TBD          | UX / Design                    | Main product flows, screen structure and initial UX definition                                               |

> Formal 42 roles (PO, PM/Scrum Master, Tech Lead/Architect and Developers) will be finalized and documented before development begins. All members remain contributors to the implementation.

## Project Management

### Work organization

The project is organized using GitHub Issues and GitHub Projects.

Current hierarchy:

- **Epic**
  - **Task**
    - **Subtask / checklist item**

Initial epics:

- **EA — Architecture and Stack Definition**
- **EU — UX, Flows and Screens**
- **E0 — Engineering Foundation**

Product implementation epics will follow after the definition phase.

### Project fields

The GitHub Project uses planning fields such as:

- Status
- Priority
- Size
- Estimate
- Start date
- Target date
- Milestone
- Assignee / Owner

### Status workflow

`Backlog → Refinement → Ready → In Progress → Review → Done`

### Meetings

The team plans to hold at least one fixed weekly synchronization meeting.

If a member cannot attend, they are expected to review the decisions made and share the status of their current work.

### Documentation

Project documentation is centralized in the shared project Drive and referenced from GitHub when relevant.

### Communication channel

TBD by the team.

## Technical Stack

The final technical stack is **under architecture review**.

The current PRD proposes the following candidate stack:

| Layer               | Proposed technology                         | Status               |
| ------------------- | ------------------------------------------- | -------------------- |
| Frontend            | React + TypeScript + Vite                   | Under review         |
| UI                  | Tailwind CSS + custom components            | Under review         |
| Backend             | NestJS + TypeScript                         | Under review         |
| Database            | PostgreSQL                                  | Under review         |
| ORM                 | Prisma                                      | Under review         |
| Real-time           | Socket.IO / WebSockets                      | Under review         |
| Authentication      | Secure cookies/tokens + Argon2              | Under review         |
| Containers          | Docker + Docker Compose (`infra/`)          | Adopted (local)      |
| Reverse proxy / TLS | Nginx (TLS for evaluation still pending)    | Adopted (HTTP local) |
| Testing             | Vitest/Jest + Supertest + Playwright        | Under review         |
| ML                  | TypeScript worker or Python/FastAPI service | Under review         |

The final choices, versions, constraints, and trade-offs will be recorded in the architecture documentation before implementation.

## Database Schema

The implemented schema currently contains `User`, `Session`, `Club`, `ClubMember`, `Media`, and `MediaMetadata` (see [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma)). The remaining domain model from the PRD is still planned:

The initial domain model defined in the PRD includes:

- `User`
- `Friendship`
- `Media`
- `MediaMetadata`
- `Club`
- `ClubMember`
- `Cycle`
- `Checkpoint`
- `Progress`
- `Post`
- `Comment`
- `Review`
- `Rating`
- `Poll`
- `Vote`
- `Message`
- `Notification`
- `RecommendationEvent`
- `Reward`
- `ModerationAction`

High-level ERD and planned constraints: [`docs/08-BANCO_ENTIDADES_INTEGRACOES.md`](docs/08-BANCO_ENTIDADES_INTEGRACOES.md).

## Features List

The following table represents the **planned scope**, not completed implementation.

| Epic | Scope                                 | Status                      |
| ---- | ------------------------------------- | --------------------------- |
| EA   | Architecture and stack definition     | Refinement                  |
| EU   | UX, navigation, flows and screens     | Refinement                  |
| E0   | Engineering foundation                | Done                        |
| E1   | Identity and access                   | In progress (auth done)     |
| E2   | Catalog and discovery                 | In progress (F01 API)       |
| E3   | Clubs and cycles                      | In progress (F01 + F02 API) |
| E4   | Progress and spoiler-aware discussion | Planned                     |
| E5   | Real-time interaction                 | Planned                     |
| E6   | Recommendations and product evolution | Planned                     |

Feature ownership will be added as implementation tasks are assigned.

## Planned Modules

The current product plan targets up to **18 potential module points**. Only fully implemented and demonstrable modules will be declared during evaluation.

### Major modules — 2 points each

| Module                          | Points | Planned product use                         | Status  |
| ------------------------------- | -----: | ------------------------------------------- | ------- |
| Frontend and backend frameworks |      2 | Web application architecture                | Planned |
| Real-time features              |      2 | Chat, presence, polls and live updates      | Planned |
| Allow users to interact         |      2 | Profiles, friends and chat                  | Planned |
| Standard user management        |      2 | Profile editing, avatar and online status   | Planned |
| Organization system             |      2 | Clubs, memberships and internal actions     | Planned |
| Recommendation system using ML  |      2 | Personalized media and club recommendations | Planned |

### Minor modules — 1 point each

| Module                | Points | Planned product use                                   | Status  |
| --------------------- | -----: | ----------------------------------------------------- | ------- |
| ORM                   |      1 | Database modeling and migrations                      | Planned |
| Notification system   |      1 | Persistent product notifications                      | Planned |
| Advanced search       |      1 | Filters, sorting and pagination                       | Planned |
| PWA                   |      1 | Installability and controlled offline support         | Planned |
| Gamification          |      1 | Achievements, badges and challenges                   | Planned |
| Content moderation AI |      1 | Automated moderation of public user-generated content | Planned |

> The module list is a planning proposal and may change after technical validation. Incomplete modules count as zero and must not be presented as completed.

## Instructions

### Prerequisites

- Git
- Docker Engine / Docker Desktop with Compose v2
- (Optional, for host-side Node work) Node.js 24 and pnpm `10.34.7`

### Local execution (Docker)

```bash
cp infra/.env.example infra/.env
# edit POSTGRES_* and JWT_ACCESS_SECRET

make up
make test
```

Open **http://localhost:8080**. Health check: `http://localhost:8080/api/health`.

Full guide: [`docs/GUIA_DE_INICIALIZAÇÃO.md`](docs/GUIA_DE_INICIALIZAÇÃO.md).

## Individual Contributions

This section will be updated throughout the project instead of being reconstructed only at the end.

| Member         | Contributions                                                                                   | Challenges / decisions |
| -------------- | ----------------------------------------------------------------------------------------------- | ---------------------- |
| Ana Carla      | Initial product documentation, backlog structure, GitHub Project organization and project setup | In progress            |
| Raquel Jacques | TBD                                                                                             | TBD                    |
| Júlio          | TBD                                                                                             | TBD                    |
| Ana Cabral     | TBD                                                                                             | TBD                    |
| João           | TBD                                                                                             | TBD                    |

## Resources

### Project sources

- **ft_transcendence Subject v21.2** — official project requirements and module rules
- **CommonRoom PRD** — product requirements, epics, business rules, dependencies and acceptance criteria
- **CommonRoom Product + Technical Blueprint** — product concept, initial architecture proposal and module strategy
- **GitHub Issues / Project** — backlog, ownership, priorities and delivery tracking

### Candidate technical references

These references may change after the architecture decision:

- React documentation — https://react.dev/
- NestJS documentation — https://docs.nestjs.com/
- PostgreSQL documentation — https://www.postgresql.org/docs/
- Prisma documentation — https://www.prisma.io/docs/
- Docker documentation — https://docs.docker.com/
- Socket.IO documentation — https://socket.io/docs/v4/
- Playwright documentation — https://playwright.dev/docs/intro

### AI usage

AI tools have been used during the initial planning phase to support:

- Structuring and reviewing product documentation
- Decomposing epics into tasks and subtasks
- Drafting acceptance criteria and Definitions of Done
- Organizing the initial GitHub backlog
- Drafting this initial README

AI-generated material is reviewed by the team before being treated as a project decision.

At this stage, no production implementation should be assumed to have been generated or validated solely through AI.

## Milestones

Current planning structure:

- **M0 — Definitions & Foundation**
  - Architecture decisions
  - UX definition
  - Engineering foundation

- **M1 — MVP**
  - Core user journey integrated and demonstrable

- **M2 — Evaluation Ready**
  - Mandatory core requirements
  - Documentation
  - Complete module evidence
  - Deployment and recovery demonstration

## Definition of Done

A feature or module is considered complete only when:

- Its functional requirements are implemented
- Success and error scenarios are tested
- Authorization and permissions are validated
- Multi-user / concurrency behavior is tested when applicable
- It is integrated with the rest of the application
- Documentation is updated
- The team can demonstrate and explain the implementation
- There are no incomplete dependencies required for the claimed module

## Project Status

**Fase atual:** produto — E1 parcial (auth), E2-F01 (API do catálogo), E3-F01 (API de clubes) e E3-F02 (API de membros e papéis)  
**Próximo:** E2-F02 (página da obra), o restante de E1/E2, telas de clube e E3-F03 (ciclos)  
**Entrega alvo:** meados de novembro/2026
