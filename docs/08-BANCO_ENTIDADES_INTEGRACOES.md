# CommonRoom — Banco de Dados, Entidades e Integrações

> **Épico pai:** `#1` — [EPIC] EA — Definição de Arquitetura e Stack  
> **Escopo:** estratégia de persistência, modelagem inicial de dados (E1–E6), constraints/concorrência e integrações externas  
> **Responsável:** Julio
> **Status:** definição técnica pronta para validação e consolidação no Epic EA

---

## 1. Objetivo e baseline atual

Este documento consolida as decisões técnicas de **persistência de dados**, **modelo de entidades e relacionamentos**, **regras de integridade e concorrência** e **integrações externas** do CommonRoom, alinhadas ao monólito modular em NestJS e à fundação de infraestrutura entregue no Épico E0.

### Estado já implementado no repositório

| Componente        | Estado atual                                                                                                                                                                                   | Referência                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Banco de dados    | PostgreSQL 16.x em imagem Alpine própria (`infra/postgres`), rede interna `commonroom_net`, sem porta `5432` exposta no host por padrão                                                        | [`02 - INFRA_DOCKER_POSTGRES_PRISMA.md`](02%20-%20INFRA_DOCKER_POSTGRES_PRISMA.md)                                            |
| ORM e migrations  | Prisma 6 (`prisma` + `@prisma/client`), `PrismaService` global no NestJS, `prisma migrate deploy` no arranque do container da API e no job `Quality` da CI                                     | [`05 - PRISMA_MIGRATIONS.md`](05%20-%20PRISMA_MIGRATIONS.md)                                                                  |
| Schema vigente    | 4 modelos ativos (`User`, `Session`, `Club` e `ClubMember`) + enums `ClubPrivacy`, `ClubRole` e `ClubMemberStatus`, 5 migrations SQL versionadas e seed idempotente com Argon2id (`make seed`) | [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) · [`apps/api/prisma/seed.ts`](../apps/api/prisma/seed.ts) |
| Operação e backup | Volume persistente `commonroom_postgres_data`, `make backup` / `make restore FILE=...`, healthcheck `GET /api/health` com `SELECT 1`                                                           | [`definicao-infraestrutura.md`](definicao-infraestrutura.md)                                                                  |

> **Diretriz de entrega:** este documento define o contrato de dados alvo do produto. As tabelas dos domínios E1 a E6 **não** serão criadas em uma única migration monolítica agora — serão aplicadas de forma incremental por épico (seção 7), mantendo o `schema.prisma`, a CI e os testes sempre sincronizados.

---

## 2. Estratégia de persistência e ORM

### 2.1 Banco de dados: PostgreSQL 16.x

**Decisão:** adotar **PostgreSQL 16.x** como banco relacional único e centralizado do monólito modular.

**Justificativa técnica:**

- **Integridade relacional e transações ACID:** o núcleo do CommonRoom (`Club → Cycle → Checkpoint → Progress → Post`, além de `Poll → Vote` e `User → Session`) exige transações multi-tabela, chaves estrangeiras fortes e unicidade garantida no banco.
- **Suporte nativo a dados semiestruturados (`JSONB`):** permite armazenar atributos heterogêneos de mídia (`MediaMetadata`), payloads de notificações (`Notification`) e sinais de interação (`RecommendationEvent`) sem multiplicar tabelas esparsas.
- **Busca avançada nativa:** índices B-tree combinados com `pg_trgm` (GIN) e busca full-text (`tsvector`) atendem ao módulo planejado de **Advanced Search (1 pt)** sem exigir um motor de busca separado (como Elasticsearch) no Compose.
- **Alinhamento operacional:** aproveita integralmente a imagem `infra/postgres`, os backups lógicos (`pg_dump`) e a validação automática em banco limpo no job `Quality` da CI.

**Trade-offs assumidos:**

- Todos os módulos compartilham o mesmo banco e a mesma instância; a separação entre domínios depende de fronteiras claras nos serviços NestJS e disciplina nas migrations.
- Alterações destrutivas em colunas/tabelas exigem o ritual de backup prévio e validação em CI documentado em [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) (§7.2).

### 2.2 ORM e acesso aos dados: Prisma 6

**Decisão:** adotar **Prisma 6** (`prisma` + `@prisma/client`) como camada oficial de modelagem, migrations e acesso a dados no backend NestJS.

**Justificativa técnica:**

- **Segurança de tipos ponta a ponta:** o Prisma Client gerado em build fornece tipagem estática das queries no TypeScript, reduzindo desalinhamentos entre banco, serviços e contratos (`packages/contracts`).
- **Ciclo de migrations determinístico:** `prisma migrate dev` gera histórico SQL versionado em `apps/api/prisma/migrations/`, enquanto `prisma migrate deploy` garante idempotência no startup do container da API e na CI.
- **Evidência direta de módulo:** atende ao módulo menor **ORM (1 pt)** da avaliação 42 com schema versionado, migrations reais e seeds idempotentes.

**Limitações conhecidas e mitigação:**

- O Prisma Schema não expressa nativamente todos os recursos do PostgreSQL (como índices parciais `WHERE ...`, `CHECK` constraints complexas ou índices GIN `pg_trgm`). Quando necessários, esses elementos serão adicionados explicitamente no arquivo `migration.sql` gerado (com `--create-only` antes de aplicar) e documentados ao lado do modelo correspondente.
- Para consultas analíticas pesadas (ex.: extração de sinais de ML) ou busca textual avançada com ranking, o backend poderá usar `prisma.$queryRaw` parametrizado de forma pontual e encapsulada no módulo dono da consulta.

### 2.3 Convenções de modelagem (alinhadas ao schema atual)

Para manter coerência com `User`, `Session`, `Club` e `ClubMember` já no schema do repositório:

| Aspecto             | Convenção adotada                                                                                                                                                                                                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chaves primárias    | `String @id @default(uuid())` (UUID v4) em todas as entidades principais                                                                                                                                                                                                                                                               |
| Nomenclatura        | Modelos em `PascalCase`; campos em `camelCase`; `enum` explícito no Prisma para estados finitos                                                                                                                                                                                                                                        |
| Timestamps          | `createdAt DateTime @default(now())` obrigatório; `updatedAt DateTime @updatedAt` em entidades mutáveis                                                                                                                                                                                                                                |
| Política de deleção | `Cascade` para vínculos estritamente dependentes (`Session`, `ClubMember`, `Vote`, `Notification`); `Restrict` para entidades referenciais com histórico compartilhado (`Media`, `Club.ownerId`); soft-delete (`deletedAt`) ou `SetNull` onde threads/auditoria precisam sobreviver (`Post`, `Comment`, `Message`, `ModerationAction`) |
| Paginação           | Cursor-based por `(createdAt, id)` para listas em tempo real e feeds (`Message`, `Notification`, `Post`); paginação com filtros/ordenação para busca avançada (`Media`, `Club`, `User`)                                                                                                                                                |
| Segredos e PII      | Nunca retornar `passwordHash` ou `refreshTokenHash`; usar `select` explícito nas consultas públicas                                                                                                                                                                                                                                    |

---

## 3. Modelo de dados: entidades e relacionamentos

O domínio do CommonRoom contempla as **20 entidades planejadas no PRD**, acrescidas da entidade `Session` (já implementada), da entidade `Club` (já implementada na F01), da entidade `ClubMember` (já implementada na F02) e de duas tabelas associativas indispensáveis para normalização limpa (`PollOption` e `UserReward`), além da previsão de `Like` como extensão leve em E4.

### 3.1 Visão geral das entidades por épico

| Épico       | Domínio                              | Entidades                                                                 | Estado atual                                                                 |
| ----------- | ------------------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **E0 / E1** | Identidade, sessão e social          | `User`, `Session`, `Friendship`                                           | `User` e `Session` implementados; `Friendship` e campos de perfil planejados |
| **E2**      | Catálogo unificado e busca           | `Media`, `MediaMetadata`                                                  | Planejado                                                                    |
| **E3**      | Clubes, ciclos e enquetes            | `Club`, `ClubMember`, `Cycle`, `Checkpoint`, `Poll`, `PollOption`, `Vote` | `Club` (F01) e `ClubMember` (F02) implementados; demais entidades planejadas |
| **E4**      | Progresso, anti-spoiler e avaliações | `Progress`, `Post`, `Comment`, `Review`, `Rating` _(+ `Like` opcional)_   | Planejado                                                                    |
| **E5**      | Tempo real e notificações            | `Message` _(clubes)_, `Notification`                                      | Planejado                                                                    |
| **E6**      | ML, gamificação e moderação          | `RecommendationEvent`, `Reward`, `UserReward`, `ModerationAction`         | Planejado                                                                    |

### 3.2 Diagramas Entidade-Relacionamento (ERD)

#### Diagrama A — Identidade, Catálogo, Clubes e Ciclos (E1–E3)

```mermaid
erDiagram
    User ||--o{ Session : "possui"
    User ||--o{ Friendship : "solicita_ou_recebe"
    User ||--o{ Club : "cria"
    User ||--o{ ClubMember : "participa"
    User ||--o{ Vote : "registra"

    Media ||--o| MediaMetadata : "detalha"
    Media ||--o{ Cycle : "consumida_em"
    Media ||--o{ PollOption : "candidata_em"

    Club ||--o{ ClubMember : "agrupa"
    Club ||--o{ Cycle : "organiza"
    Club ||--o{ Poll : "abre"

    Cycle ||--o{ Checkpoint : "define"
    Poll ||--o{ PollOption : "oferece"
    Poll ||--o{ Vote : "recebe"
    PollOption ||--o{ Vote : "recebe"

    User {
        uuid id PK
        string username UK
        string email UK
        string passwordHash
        string displayName "nullable"
        text bio "nullable"
        string avatarUrl "nullable"
        enum role
        datetime lastSeenAt "nullable"
    }

    Session {
        uuid id PK
        uuid userId FK
        string refreshTokenHash
        datetime expiresAt
        datetime revokedAt
    }

    Friendship {
        uuid id PK
        uuid requesterId FK
        uuid addresseeId FK
        string pairKey UK
        enum status
    }

    Media {
        uuid id PK
        enum type
        string title
        int releaseYear
        enum progressUnit
        int totalUnits
        enum externalSource
        string externalId
        datetime syncedAt
    }

    MediaMetadata {
        uuid id PK
        uuid mediaId FK,UK
        string[] genres "TEXT[] / GIN"
        string[] creators "TEXT[] / GIN"
        jsonb attributes
    }

    Club {
        uuid id PK
        uuid ownerId FK
        string name
        string slug UK
        string description
        string language
        enum privacy
        text rules
    }

    ClubMember {
        uuid id PK
        uuid clubId FK
        uuid userId FK
        enum role
        enum status
        datetime joinedAt
    }

    Cycle {
        uuid id PK
        uuid clubId FK
        uuid mediaId FK
        enum status
        datetime startDate
        datetime endDate
    }

    Checkpoint {
        uuid id PK
        uuid cycleId FK
        int order
        string label
        int targetValue
        datetime dueDate
    }

    Poll {
        uuid id PK
        uuid clubId FK
        uuid createdById FK
        string title
        enum status
        datetime closesAt
    }

    PollOption {
        uuid id PK
        uuid pollId FK
        uuid mediaId FK
        string label
    }

    Vote {
        uuid id PK
        uuid pollId FK
        uuid pollOptionId FK
        uuid userId FK
    }
```

#### Diagrama B — Progresso, Discussões Anti-Spoiler, Tempo Real e Evolução (E4–E6)

```mermaid
erDiagram
    User ||--o{ Progress : "acompanha"
    User ||--o{ Post : "publica"
    User ||--o{ Comment : "comenta"
    User ||--o{ Review : "escreve"
    User ||--o{ Rating : "avalia"
    User ||--o{ Message : "envia"
    User ||--o{ Notification : "recebe"
    User ||--o{ RecommendationEvent : "gera"
    User ||--o{ UserReward : "desbloqueia"
    User ||--o{ ModerationAction : "executa_ou_sofre"

    Media ||--o{ Progress : "medida_por"
    Media ||--o{ Review : "recebe"
    Media ||--o{ Rating : "recebe"
    Media ||--o{ RecommendationEvent : "referenciada_em"

    Club ||--o{ Post : "contem"
    Club ||--o{ Message : "sala_de_chat"
    Cycle ||--o{ Post : "contextualiza"
    Checkpoint ||--o{ Post : "protege_spoiler"
    Post ||--o{ Comment : "recebe"
    Review ||--o{ Comment : "recebe"
    Reward ||--o{ UserReward : "concedida_em"

    Progress {
        uuid id PK
        uuid userId FK
        uuid mediaId FK
        int currentValue
        decimal percentage
        enum status
    }

    Post {
        uuid id PK
        uuid clubId FK
        uuid cycleId FK "nullable"
        uuid checkpointId FK "nullable"
        uuid authorId FK "nullable (SetNull)"
        string title
        text content
        int spoilerThreshold "nullable"
        datetime deletedAt "nullable"
    }

    Comment {
        uuid id PK
        uuid authorId FK "nullable (SetNull)"
        uuid postId FK "nullable"
        uuid reviewId FK "nullable"
        uuid parentId FK "nullable"
        text content
        datetime deletedAt "nullable"
    }

    Review {
        uuid id PK
        uuid userId FK
        uuid mediaId FK
        text body
        boolean containsSpoiler
        datetime deletedAt "nullable"
    }

    Rating {
        uuid id PK
        uuid userId FK
        uuid mediaId FK
        decimal score
    }

    Message {
        uuid id PK
        uuid clubId FK
        uuid senderId FK "nullable (SetNull)"
        uuid clientMessageId "nullable, idempotencia"
        text content
        datetime createdAt
        datetime deletedAt "nullable"
    }

    Notification {
        uuid id PK
        uuid userId FK
        enum type
        jsonb payload
        datetime readAt
    }

    RecommendationEvent {
        uuid id PK
        uuid userId FK
        uuid mediaId FK
        uuid clubId FK
        enum eventType
        float weight
        jsonb context
    }

    Reward {
        uuid id PK
        string code UK
        string name
        enum category
        jsonb criteria
    }

    UserReward {
        uuid id PK
        uuid userId FK
        uuid rewardId FK
        datetime unlockedAt
    }

    ModerationAction {
        uuid id PK
        enum targetType
        uuid targetId
        enum source
        enum decision
        float confidenceScore
        string reason
        uuid actorId FK "nullable (SetNull / IA)"
    }
```

---

### 3.3 Detalhamento das entidades por domínio

#### E1 — Identidade, Sessão e Social

- **`User`** _(existente — a evoluir em E1)_: mantém `id`, `username`, `email`, `passwordHash`, `createdAt`, `updatedAt`. Em E1 recebe campos de perfil e gestão padrão de usuário: `displayName`, `bio`, `avatarUrl`, `role` (`USER | ADMIN`) e `lastSeenAt`. A presença online em tempo real vive em memória no gateway Socket.IO (não como coluna persistida), evitando dessincronização em quedas abruptas de conexão.
- **`Session`** _(existente — estável)_: controle de sessões independentes com `refreshTokenHash` (SHA-256), `expiresAt` e `revokedAt`, conforme [`06 - AUTHENTICATION.md`](06%20-%20AUTHENTICATION.md).
- **`Friendship`**: representa solicitação, amizade aceita ou bloqueio entre dois usuários (`requesterId`, `addresseeId`, `status`: `PENDING | ACCEPTED | BLOCKED`, `pairKey` canônico derivado dos dois UUIDs ordenados).

#### E2 — Catálogo Unificado de Mídia

- **`Media`**: entidade canônica única para os 4 formatos suportados (`type`: `BOOK | MOVIE | SERIES | ANIME`). Armazena os campos comuns e indexáveis para busca e progresso: `title`, `originalTitle`, `synopsis`, `coverUrl`, `releaseYear`, `progressUnit` (`PAGE | CHAPTER | MINUTE | EPISODE | PERCENT`), `totalUnits`, `externalSource` (`LOCAL | TMDB | OPEN_LIBRARY | GOOGLE_BOOKS | ANILIST | JIKAN`), `externalId` e `syncedAt`.
- **`MediaMetadata`**: relação 1:1 com `Media`. Centraliza atributos específicos por tipo (ex.: ISBN/editora/páginas para livro; diretor/elenco/duração para filme; temporadas/episódios/status para série e anime), expondo `genres` e `creators` como arrays nativos (`String[]` no Prisma / `TEXT[]` no PostgreSQL, indexados com `GIN` para filtros de _Advanced Search_) e `attributes` em `JSONB` para metadados complementares.

#### E3 — Clubes, Ciclos e Enquetes

- **`Club`**: unidade central de comunidade. **Já no schema:** `name`, `slug`, `description`, `language`, `rules`, `privacy` (`PUBLIC | PRIVATE | INVITE_ONLY`), `ownerId` (`ON DELETE RESTRICT`). `coverUrl` permanece planejado. API da F01: [`09 - CLUBS.md`](09%20-%20CLUBS.md).
- **`ClubMember`**: **já no schema.** Associação `User ↔ Club` com controle de papel (`role`: `OWNER | MODERATOR | MEMBER`) e ciclo de vida (`status`: `ACTIVE | PENDING | INVITED | BANNED`, `joinedAt`). Unicidade `(clubId, userId)`; `ON DELETE CASCADE` a partir de `Club` e de `User`. API da F02: [`10 - CLUB MEMBERS.md`](10%20-%20CLUB%20MEMBERS.md).
- **`Cycle`**: ciclo de consumo de uma `Media` dentro de um `Club` (`startDate`, `endDate`, `status`: `PLANNED | ACTIVE | COMPLETED | ARCHIVED`). **Premissa inicial do MVP:** um clube possui no máximo **1 ciclo `ACTIVE` simultâneo**, preservando histórico completo de ciclos encerrados.
- **`Checkpoint`**: marco progressivo dentro de um `Cycle` (`order`, `label`, `targetValue`, `dueDate`), usado tanto para ritmo do grupo quanto como referência de bloqueio anti-spoiler.
- **`Poll` e `PollOption`**: enquetes vinculadas ao `Club` para escolha do próximo título/ciclo ou decisões do grupo (`title`, `status`: `OPEN | CLOSED`, `closesAt`, `allowMultiple: false` por padrão). Cada `PollOption` pode apontar para uma `Media` do catálogo local ou conter rótulo textual.
- **`Vote`**: registra o voto de um membro (`userId`) em uma `PollOption` de uma `Poll`, com atualização em tempo real via Socket.IO.

#### E4 — Progresso, Discussões Anti-Spoiler e Avaliações

- **`Progress`**: progresso global do `User` em uma `Media`, armazenando `currentValue`, `percentage` (0 a 100), `status` (`PLANNING | IN_PROGRESS | COMPLETED | DROPPED`) e `updatedAt`. **Premissa do MVP (progresso global por mídia):** existe no máximo **1 registro por `(userId, mediaId)`**, refletindo o avanço do usuário em todos os clubes/ciclos daquela obra (sem `cycleId` em `Progress`; o vínculo com o ciclo ativo é derivado via `Cycle.mediaId`).
- **`Post`**: tópico de discussão dentro de um `Club` (opcionalmente vinculado a `Cycle` e `Checkpoint`), com `authorId` **nullable** (`String?`) para suportar `onDelete: SetNull`. Para **autorização anti-spoiler no backend**, a regra determinística de precedência é `effectiveThreshold = checkpoint.targetValue ?? post.spoilerThreshold ?? 0`: quando `checkpointId` está preenchido, **`Checkpoint.targetValue` prevalece** (acompanhando eventuais ajustes no ciclo); `spoilerThreshold` só é aplicado quando `checkpointId` é `null` (post avulso fora de checkpoint). Se ambos forem `null` ou `0`, o post é livre de spoiler. Autor do post e moderadores/`OWNER` do clube têm acesso irrestrito.
- **`Comment`**: comentários vinculados a um `Post` ou a uma `Review` (exatamente um alvo preenchido), com `authorId` **nullable** (`String?`) para `onDelete: SetNull`, suporte opcional a resposta (`parentId`) e soft-delete (`deletedAt`) para não quebrar fios de discussão.
- **`Rating` e `Review`**: mantidos como entidades separadas conforme o PRD — permite que o usuário dê uma nota rápida (`Rating`, escala `1.0` a `5.0`, passos de `0.5`) sem obrigar resenha escrita, e publique uma resenha completa (`Review`, com flag `containsSpoiler`) de forma independente.
- **`Like` _(extensão leve em E4)_**: caso o fluxo de curtidas em posts/reviews/comentários entre no MVP de E4, será modelado como entidade associativa única `(userId, targetType, targetId)` com índice único para idempotência.

#### E5 — Tempo Real (Chat de Clubes) e Notificações

- **`Message`**: mensagens persistidas do **chat em tempo real de clubes** (`clubId`, `senderId` **nullable** para `onDelete: SetNull`, `clientMessageId` opcional para idempotência no envio, `content`, `createdAt`, `editedAt`, `deletedAt`).
  - **Escopo definido para o MVP:** exclusivamente chat em salas de **clubes** (`clubId` obrigatório), integrado às salas do Socket.IO (`club:<clubId>`).
  - **Extensibilidade:** caso mensagens diretas (DM) entre amigos sejam incluídas em uma fase futura, basta introduzir uma entidade `Conversation` / `ConversationParticipant` ou migrar `clubId` para opcional com validação de alvo, sem retrabalho no mecanismo de paginação e entrega em tempo real.
- **`Notification`**: notificações persistentes entregues em tempo real (Socket.IO) e consultáveis via REST (`userId`, `type`: `FRIEND_REQUEST | CLUB_INVITE | CYCLE_STARTED | POLL_OPENED | NEW_COMMENT | REWARD_UNLOCKED | MODERATION_NOTICE`, `payload` `JSONB`, `readAt`, `createdAt`).

#### E6 — Recomendações (ML), Gamificação e Moderação

- **`RecommendationEvent`**: trilha append-only de sinais de comportamento (`userId`, `mediaId`, `clubId`, `eventType`: `VIEW | SEARCH_CLICK | JOIN_CLUB | PROGRESS_UPDATE | RATE | REVIEW | REC_IMPRESSION | REC_CLICK`, `weight`, `context` `JSONB`, `createdAt`) que alimenta o motor de ML.
- **`Reward` e `UserReward`**: `Reward` define o catálogo de conquistas, badges e desafios (`code` único, `name`, `description`, `category`, `iconKey`, `criteria` `JSONB`); `UserReward` registra os desbloqueios persistentes por usuário (`unlockedAt`, `progressMeta` `JSONB`).
- **`ModerationAction`**: auditoria de moderação automatizada (IA) e manual sobre conteúdo público gerado por usuários (`targetType`: `POST | COMMENT | REVIEW | MESSAGE | CLUB`, `targetId`, `source`: `AI | HUMAN`, `decision`: `APPROVED | FLAGGED | HIDDEN | REMOVED`, `confidenceScore`, `reason`, `actorId` opcional quando a origem for `AI`).

---

### 3.4 Matriz de relacionamentos e políticas de exclusão

| Relação                                             | Cardinalidade | Política `onDelete`     | Justificativa                                                                                                      |
| --------------------------------------------------- | ------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `User` → `Session`                                  | 1:N           | `Cascade`               | Já implementada; sessões não existem sem usuário                                                                   |
| `User` → `Club`                                     | 1:N           | `Restrict`              | Já implementada; apagar o owner não apaga o clube                                                                  |
| `User` → `Friendship`                               | 1:N (2 FKs)   | `Cascade`               | Remoção de conta encerra vínculos de amizade                                                                       |
| `Media` → `MediaMetadata`                           | 1:1           | `Cascade`               | Metadados pertencem exclusivamente ao título                                                                       |
| `Media` → `Cycle` / `Review` / `Rating`             | 1:N           | `Restrict`              | Impede apagar mídia já referenciada em histórico comunitário                                                       |
| `Club` → `ClubMember`                               | 1:N           | `Cascade`               | Já implementada; membros pertencem ao ciclo de vida do clube                                                       |
| `User` → `ClubMember`                               | 1:N           | `Cascade`               | Já implementada; apagar a conta remove as filiações                                                                |
| `Club` → `Poll` / `Message`                         | 1:N           | `Cascade`               | Artefatos internos pertencem ao ciclo de vida do clube                                                             |
| `Club` → `Cycle` → `Checkpoint`                     | 1:N → 1:N     | `Cascade`               | Estrutura hierárquica do clube                                                                                     |
| `Poll` → `PollOption` → `Vote`                      | 1:N → 1:N     | `Cascade`               | Votos e opções dependem da enquete                                                                                 |
| `User` → `Post` / `Comment` / `Message`             | 1:N           | `SetNull` + `deletedAt` | FKs `authorId` e `senderId` são nullable (`String?`); preserva integridade de discussões/chat ("usuário removido") |
| `User` → `Progress` / `Notification` / `UserReward` | 1:N           | `Cascade`               | Dados estritamente pessoais do usuário                                                                             |
| `Reward` → `UserReward`                             | 1:N           | `Restrict`              | Evita perda silenciosa de conquistas já concedidas                                                                 |
| `User` (actor) → `ModerationAction`                 | 1:N           | `SetNull`               | FK `actorId` é nullable (`String?`, também nulo para ações de IA); mantém trilha de auditoria intacta              |

---

## 4. Constraints críticas, concorrência e índices

### 4.1 Constraints críticas (integridade no banco)

| Entidade     | Constraint                                    | Definição técnica (Prisma / SQL)                                                                                                      | Regra garantida                                                            |
| ------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `User`       | Unicidade de conta                            | `email @unique`, `username @unique` _(já existente)_                                                                                  | Sem contas duplicadas; email normalizado em lowercase na API               |
| `Friendship` | Sem duplicidade bidirecional nem auto-amizade | `pairKey @unique` (ex.: `min(a,b) + ":" + max(a,b)`) + `CHECK ("requesterId" <> "addresseeId")` _(SQL via `--create-only`)_           | Impede `A→B` e `B→A` simultâneos e auto-solicitação                        |
| `Media`      | Unicidade por fonte externa                   | `@@unique([externalSource, externalId])` _(com `externalId` não nulo para fontes externas)_                                           | Evita duplicação do mesmo título ao importar APIs externas                 |
| `Club`       | Slug único                                    | `slug @unique` _(já existente)_                                                                                                       | URLs canônicas únicas por clube                                            |
| `ClubMember` | Filiação única                                | `@@unique([clubId, userId])` _(já existente)_                                                                                         | Usuário não pode entrar duas vezes no mesmo clube                          |
| `Cycle`      | Um ciclo ativo por clube (MVP)                | Índice parcial SQL _(`--create-only`)_: `CREATE UNIQUE INDEX cycle_one_active_per_club ON "Cycle" ("clubId") WHERE status = 'ACTIVE'` | Garante no máximo 1 ciclo ativo por clube                                  |
| `Checkpoint` | Ordem única no ciclo                          | `@@unique([cycleId, order])`                                                                                                          | Impede dois marcos na mesma posição                                        |
| `Vote`       | Voto único por enquete                        | `@@unique([pollId, userId])`                                                                                                          | Impede voto duplicado em enquetes de escolha única                         |
| `Progress`   | Um progresso global por mídia + limites       | `@@unique([userId, mediaId])` + `CHECK ("currentValue" >= 0 AND percentage >= 0 AND percentage <= 100)` _(SQL via `--create-only`)_   | Consistência do progresso global por obra e base confiável p/ anti-spoiler |
| `Rating`     | Uma nota por mídia + faixa                    | `@@unique([userId, mediaId])` + `CHECK (score >= 1.0 AND score <= 5.0)` _(SQL via `--create-only`)_                                   | Evita inflação artificial de média                                         |
| `Review`     | Uma resenha por mídia                         | Índice parcial SQL _(`--create-only`)_: `UNIQUE ("userId", "mediaId") WHERE "deletedAt" IS NULL`                                      | Uma resenha ativa por usuário em cada título                               |
| `Comment`    | Alvo exclusivo (XOR)                          | `CHECK (("postId" IS NOT NULL)::int + ("reviewId" IS NOT NULL)::int = 1)` _(SQL via `--create-only`)_                                 | Comentário pertence exclusivamente a um `Post` ou a uma `Review`           |
| `Message`    | Idempotência de envio no chat                 | Índice parcial SQL _(`--create-only`)_: `UNIQUE ("senderId", "clientMessageId") WHERE "clientMessageId" IS NOT NULL`                  | Evita duplicação de mensagens em retries de rede/Socket.IO                 |
| `UserReward` | Conquista única                               | `@@unique([userId, rewardId])`                                                                                                        | Impede concessão duplicada de badge                                        |

> **Nota sobre constraints SQL customizadas:** conforme a §2.2, todas as `CHECK` constraints (`Friendship`, `Progress`, `Rating`, `Comment`) e índices parciais (`Cycle`, `Review`, `Message`) não expressos nativamente no `schema.prisma` são adicionados manualmente no `migration.sql` gerado com `prisma migrate dev --create-only`, antes da aplicação da migration.

### 4.2 Pontos de concorrência e estratégias de proteção

| Cenário concorrente                                  | Risco                                                                            | Estratégia adotada                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rotação de refresh token (`Session`)**             | Duas requisições paralelas renovarem o mesmo token                               | **Já implementado:** `updateMany` condicional validando `refreshTokenHash`, `revokedAt: null` e `expiresAt > now` ([`06 - AUTHENTICATION.md`](06%20-%20AUTHENTICATION.md))                                                                                                                                                                                     |
| **Votação simultânea e fechamento de `Poll`**        | Duplo voto ou voto aceito após o encerramento                                    | Transação Prisma validando `Poll.status === 'OPEN'` e `closesAt > now()` + `@@unique([pollId, userId])` (ou `upsert` quando troca de voto for permitida antes do encerramento)                                                                                                                                                                                 |
| **Importação concorrente da mesma mídia (`Media`)**  | Dois usuários selecionam o mesmo título externo no mesmo instante → erro `P2002` | `upsert` atômico por `(externalSource, externalId)` com fallback de leitura caso ocorra conflito em corrida de inserção                                                                                                                                                                                                                                        |
| **Gestão de papéis em `ClubMember`**                 | Último `OWNER` sair ou ser rebaixado, deixando clube órfão                       | **Já na API:** o owner não sai, não é removido e não altera o próprio papel. Transferência de ownership e `SELECT ... FOR UPDATE` ficam para quando houver mais de um owner.                                                                                                                                                                                   |
| **Atualização de `Progress` e leitura anti-spoiler** | Usuário tentar ler `Post` acima do seu progresso real                            | **Autorização 100% server-side:** a API consulta o progresso global `(userId, mediaId)` do usuário autenticado (tratando ausência como `0`) e aplica `effectiveThreshold = checkpoint.targetValue ?? post.spoilerThreshold ?? 0`; conteúdos acima desse limite são bloqueados/ocultados na resposta (exceto para autor do post e moderadores/`OWNER` do clube) |
| **Chat de clube (`Message`) + reconexão Socket.IO**  | Perda ou duplicação de mensagens durante queda de conexão                        | Persistir primeiro no PostgreSQL com deduplicação opcional via `(senderId, clientMessageId)` para gerar `(createdAt, id)` canônico e só então emitir o evento Socket.IO; na reconexão, o cliente ressincroniza via REST usando cursor do último `(createdAt, id)` recebido                                                                                     |
| **Concessão de `UserReward` e moderação assíncrona** | Retries de eventos gerarem badges ou ações duplicadas                            | Escrita idempotente (`createMany({ skipDuplicates: true })` / `upsert`) e registro auditável em `ModerationAction`                                                                                                                                                                                                                                             |

### 4.3 Índices estratégicos planejados

- **Busca avançada (`E2` / _Advanced Search_):**
  - `Media(type, releaseYear)` e índice GIN (`pg_trgm`) em `Media(title)` e `Club(name)` para busca parcial case-insensitive rápida.
  - `MediaMetadata(genres)` e `MediaMetadata(creators)` (`TEXT[]`) com índices GIN para filtragem por gênero e criador/autor.
- **Leitura temporal quente (`E3`–`E5`):**
  - `Message(clubId, createdAt DESC, id DESC)` — paginação do chat de clube.
  - `Notification(userId, readAt, createdAt DESC)` — contagem de não lidas e caixa de notificações.
  - `Post(clubId, cycleId, createdAt DESC)` e `Post(checkpointId)` — listagem filtrada por ciclo/spoiler.
  - `ClubMember(userId, status)` — **já no schema**; listagem rápida dos clubes do usuário autenticado.
- **Recomendações e moderação (`E6`):**
  - `RecommendationEvent(userId, createdAt DESC)` e `RecommendationEvent(mediaId, eventType)`.
  - `ModerationAction(targetType, targetId, createdAt DESC)` e `ModerationAction(decision, createdAt DESC)` para fila de revisão.

---

## 5. Integrações externas: mapeamento, custos, limites e riscos

### 5.1 Mapa de integrações por necessidade do produto

| Domínio / Módulo                    | Opção principal adotada                                                                                                                                       | Alternativa avaliada                | Natureza                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------- |
| **Catálogo — Filmes e Séries**      | **TMDB API** (v3)                                                                                                                                             | OMDb API                            | Externa (REST)                     |
| **Catálogo — Livros**               | **Open Library API**                                                                                                                                          | Google Books API                    | Externa (REST)                     |
| **Catálogo — Anime**                | **AniList GraphQL API**                                                                                                                                       | Jikan API (MyAnimeList)             | Externa (GraphQL / REST)           |
| **Moderação de conteúdo IA (1 pt)** | **Híbrida via interface `ModerationProvider`:** API externa gratuita (ex.: OpenAI Moderation ou Perspective API) + fallback local (regras/classificador leve) | Apenas API paga externa             | Externa opcional + fallback local  |
| **Recomendação com ML (2 pts)**     | **Serviço/worker interno** (módulo TypeScript no NestJS ou serviço Python/FastAPI no Compose lendo do Postgres)                                               | API externa de recomendação         | Interna (zero dependência externa) |
| **Upload de avatares / capas**      | **Armazenamento local em volume Docker** servido pelo Nginx (`/uploads/...`)                                                                                  | AWS S3 / Cloudflare R2 / Cloudinary | Interna (self-contained)           |
| **E-mail transacional**             | **Fora do escopo do MVP**                                                                                                                                     | Resend / SMTP                       | Não adotada no M1                  |

### 5.2 Avaliação de custos, limites, segurança e riscos

| Integração                          | Custo                                               | Auth / Secret                                                           | Rate limits e restrições conhecidas                                                                                                   | Riscos principais                                                                | Mitigação                                                                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TMDB API**                        | Gratuito (uso não comercial/acadêmico)              | `TMDB_API_READ_TOKEN` (ou `TMDB_API_KEY`) via `infra/.env`              | ~40–50 req/s (limite brando sujeito a throttling); exige atribuição visual/crédito à TMDB; URLs de imagem via CDN própria             | Indisponibilidade na banca; mudança de chave; limite em buscas sem debounce      | Cache local canônico (`Media`), debounce no frontend, timeout de 4 s, seed local com filmes/séries                                                                                                |
| **Open Library API**                | Gratuito e aberto                                   | Nenhuma chave obrigatória (enviar `User-Agent` identificando o projeto) | Uso justo (~100 req / 5 min recomendado em endpoints de busca); metadados ocasionalmente incompletos (ex.: número de páginas ausente) | Latência variável e registros sem capa ou sem contagem de páginas                | Normalizador defensivo (fallback `progressUnit = PERCENT` se páginas faltarem), cache local e opção de fallback para **Google Books API** (`GOOGLE_BOOKS_API_KEY` opcional, cota gratuita diária) |
| **AniList GraphQL API**             | Gratuito                                            | Não exige token para leitura pública                                    | 90 req/min (reduzido dinamicamente em períodos de carga); consultas GraphQL bem estruturadas com contagem de episódios                | Throttling (HTTP `429`) em picos de busca                                        | Queries enxutas, respeito ao header `Retry-After`, cache local (`Media`) e alternativa de adapter **Jikan** (~3 req/s, 60 req/min)                                                                |
| **Moderação IA**                    | Gratuito (free tier) / custo zero no fallback local | `MODERATION_API_KEY` opcional em `infra/.env`                           | Free tiers possuem limite de requisições/minuto e política de dados (não enviar dados sensíveis/PII)                                  | Chave expirada, bloqueio de rede ou latência travando criação de posts/mensagens | Encapsular atrás de `ModerationProvider`; executar com timeout curto ou assíncrono em fila leve; fallback determinístico local garante demonstração funcional mesmo sem internet                  |
| **Recomendação ML (Interno)**       | Custo zero                                          | Credenciais internas do Postgres na rede Docker                         | Limitado apenas a CPU/memória do host local da avaliação                                                                              | Modelo pesado atrasar requests HTTP                                              | Pré-cálculo assíncrono/periódico (ex.: filtragem colaborativa / similaridade por gêneros + `Rating` + `RecommendationEvent`), retornando resultados cacheados rapidamente                         |
| **Avatares locais (Volume Docker)** | Custo zero                                          | Nenhuma credencial externa                                              | Espaço em disco local; exige backup do volume se desejado fora do banco                                                               | Upload malicioso (XSS via SVG, arquivos gigantes, path traversal)                | Aceitar apenas `JPEG/PNG/WEBP` validados por magic bytes, limite rígido (ex.: 2 MB), renomear arquivo para UUID e servir via Nginx com cabeçalhos seguros                                         |

### 5.3 Diretrizes obrigatórias de segurança e operação das integrações

Em conformidade com [`definicao-infraestrutura.md`](definicao-infraestrutura.md):

1. **Zero segredos no frontend e no Git:** todas as chamadas a APIs externas são executadas exclusivamente pelo backend NestJS. Variáveis (`TMDB_API_READ_TOKEN`, `MODERATION_API_KEY`, etc.) vivem apenas em `infra/.env` (gitignored), com placeholders documentados em `infra/.env.example`.
2. **Startup resiliente (`make up`):** a ausência de chaves externas opcionais **nunca** deve impedir a API de subir; o provedor correspondente é desabilitado com log estruturado de aviso e o catálogo/fallback local continua operacional.
3. **Resiliência HTTP:** toda integração externa deve definir timeout explícito (3–5 s), tratamento de `429`/`5xx` e mapeamento de erros sem vazar tokens ou stack traces ao cliente.

---

## 6. Estratégia inicial de catálogo externo vs local

### 6.1 Arquitetura híbrida: _Search External → Lazy Import → Local Canonical Cache_

Para equilibrar a amplitude do catálogo (livros, filmes, séries e anime) com performance, integridade referencial e confiabilidade na avaliação da 42, o CommonRoom adota um **catálogo híbrido com banco local como fonte única de verdade**.

```mermaid
flowchart LR
    Web["SPA React<br/>Busca / Detalhe"]
    API["NestJS · CatalogModule"]
    DB[("PostgreSQL<br/>Media + MediaMetadata")]
    Adapters["Catalog Providers<br/>TMDB · Open Library · AniList"]

    Web -->|"1. GET /api/media/search?q=...&type=..."| API
    API -->|"2. Consulta catálogo local"| DB
    API -.->|"3. Se busca externa habilitada e cache insuficiente"| Adapters
    Adapters -.->|"4. Resultados normalizados"| API
    API -->|"5. Lista unificada (local + candidatos externos)"| Web
    Web -->|"6. Seleciona / cria ciclo / avalia"| API
    API -->|"7. Lazy Upsert por (externalSource, externalId)"| DB
    DB -->|"8. Media.id canônico local"| API
```

### 6.2 Regras da estratégia híbrida

1. **Fonte de verdade local:** nenhuma tabela do domínio (`Cycle`, `Progress`, `Review`, `Rating`, `PollOption`, `RecommendationEvent`) armazena IDs externos soltos. Toda referência interna aponta exclusivamente para `Media.id` (UUID no PostgreSQL).
2. **Padrão Adapter por tipo de mídia:** o módulo `CatalogModule` expõe uma interface única `MediaCatalogProvider` (`search`, `findByExternalId`), implementada por provedores isolados (`TmdbProvider`, `OpenLibraryProvider`, `AniListProvider`), normalizando formatos distintos para um contrato único.
3. **Importação sob demanda (_Lazy Upsert_):** buscar um título não grava dezenas de resultados irrelevantes no banco. A persistência em `Media` + `MediaMetadata` ocorre somente quando o usuário interage de fato com o título (abre detalhes persistíveis, inicia progresso, cria ciclo, vota/propõe em enquete ou avalia).
4. **Atualização controlada (`syncedAt`):** títulos já persistidos são servidos diretamente do PostgreSQL. Uma revalidação externa opcional só ocorre após TTL longo (ex.: 14–30 dias) ou sob gatilho explícito, preservando cotas das APIs externas.
5. **Garantia de funcionamento offline e na avaliação 42:**
   - O `apps/api/prisma/seed.ts` será expandido incrementalmente para pré-popular um conjunto curado de títulos nos 4 formatos (`BOOK`, `MOVIE`, `SERIES`, `ANIME`), além de usuários, clube e ciclo de demonstração.
   - Se uma API externa estiver fora do ar ou sem credencial configurada, o sistema degrada graciosamente para busca e navegação sobre o catálogo local já persistido (mais criação manual/admin caso necessário).
   - Imagens de capa externas utilizam fallback visual estático no frontend caso o CDN remoto falhe.

---

## 7. Estratégia evolutiva de migrations (M0 → M2)

Em vez de introduzir ~20 tabelas de uma vez durante o M0, o schema Prisma evoluirá junto com a implementação de cada épico de produto, preservando PRs pequenos, testes focados e a CI sempre verde:

| Etapa      | Épico       | Entidades / alterações no `schema.prisma`                                            | Validação mínima na entrega                                               |
| ---------- | ----------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| **Feito**  | **E0 / E1** | `User`, `Session` _(auth)_                                                           | `migrate deploy` + `auth.db.e2e-spec.ts`                                  |
| **Feito**  | **E3-F01**  | `Club` + enum `ClubPrivacy` _(migration `add_club`)_                                 | `migrate deploy` + `clubs.db.e2e-spec.ts`                                 |
| **Feito**  | **E3-F02**  | `ClubMember` + enums `ClubRole` e `ClubMemberStatus` _(migration `add_club_member`)_ | `migrate deploy` + `club-members.db.e2e-spec.ts`                          |
| **Fase 1** | **E1**      | Expansão de `User` (perfil, avatar, presença) + `Friendship`                         | Constraints de `pairKey` + testes de amizade/perfil                       |
| **Fase 2** | **E2**      | `Media`, `MediaMetadata` + extensões/índices de busca (`pg_trgm`)                    | Lazy upsert concorrente + testes de busca avançada + seed de catálogo     |
| **Fase 3** | **E3**      | `Cycle`, `Checkpoint`, `Poll`, `PollOption`, `Vote`                                  | Índice parcial de ciclo ativo + concorrência em votos                     |
| **Fase 4** | **E4**      | `Progress`, `Post`, `Comment`, `Review`, `Rating` _(+ `Like` se confirmado)_         | Testes de autorização anti-spoiler server-side + bounds de progresso/nota |
| **Fase 5** | **E5**      | `Message` (chat de clubes), `Notification`                                           | Testes de paginação por cursor + reconexão Socket.IO                      |
| **Fase 6** | **E6**      | `RecommendationEvent`, `Reward`, `UserReward`, `ModerationAction`                    | Idempotência de conquistas/moderação + pipeline de recomendação           |

Em todas as fases, permanecem obrigatórias as regras de [`05 - PRISMA_MIGRATIONS.md`](05%20-%20PRISMA_MIGRATIONS.md): nunca editar migrations já integradas em `main`, executar `make backup` antes de migrations destrutivas e validar `prisma migrate deploy` tanto localmente (`make up`) quanto no job `Quality` da CI.

---

## 8. Premissas, riscos e pontos em aberto para consolidação no Epic EA

### Premissas assumidas nesta definição

- **Progresso global por mídia (`Progress`):** no MVP existe no máximo **1 progresso por `(userId, mediaId)`**, compartilhado entre todos os clubes/ciclos que consumam a mesma obra; suporte a progressos isolados por ciclo (releituras simultâneas) fica como evolução pós-MVP caso o produto passe a exigir.
- **Chat (`Message`):** escopo inicial restrito a salas de **clubes** (`clubId`), mantendo o modelo preparado para eventual extensão a DMs entre amigos em fase posterior.
- **Ciclos simultâneos:** no máximo **1 ciclo `ACTIVE` por clube** no MVP (com histórico de ciclos encerrados e fila de ciclos planejados).
- **Avatares e uploads:** armazenados em **volume Docker local** servido via Nginx, evitando dependência paga externa na avaliação 42.
- **E-mail transacional:** fora do escopo do MVP.

### Riscos técnicos e decisões complementares no fechamento do Epic EA

| Ponto em aberto / risco                                                                                                                   | Impacto                                                                              | Dono sugerido para alinhamento |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------ |
| Definição final do motor de ML (worker TypeScript no NestJS vs serviço Python/FastAPI no Compose)                                         | Define se haverá um 4º serviço no `docker-compose.yaml` e como ele lerá o PostgreSQL | Arquitetura + Data + Infra     |
| Escolha definitiva do provedor principal de Moderação IA (API free tier vs classificador local)                                           | Define necessidade de chave externa em `infra/.env.example` e requisitos de latência | Data + Backend                 |
| Confirmação de curtidas (`Like`) e feed de atividades (derivado via queries vs tabela dedicada) no escopo do M1                           | Pequeno ajuste no schema de E4                                                       | Produto + Data                 |
| Política de exposição de `GET /api/users` e privacidade de perfis (já apontada em [`06 - AUTHENTICATION.md`](06%20-%20AUTHENTICATION.md)) | Alinhar permissões de leitura antes de expandir `User` e `Friendship` em E1          | Backend + Segurança            |

---

## 9. Checklist de entrega (rastreabilidade da task)

### Subtasks

- [x] Definir tecnologia de banco de dados _(Seção 2.1)_
- [x] Definir ORM ou estratégia de acesso aos dados _(Seções 2.2 e 2.3)_
- [x] Mapear principais entidades do produto _(Seções 3.1 e 3.3)_
- [x] Mapear relacionamentos entre entidades _(Seções 3.2 e 3.4)_
- [x] Identificar constraints e pontos de concorrência _(Seções 4.1, 4.2 e 4.3)_
- [x] Mapear integrações externas necessárias _(Seção 5.1)_
- [x] Avaliar custos, limites e riscos das integrações _(Seções 5.2 e 5.3)_
- [x] Definir estratégia inicial de catálogo externo/local _(Seção 6)_

### Critérios de aceite

- [x] Banco e estratégia de persistência definidos
- [x] Principais entidades e relacionamentos documentados
- [x] Constraints críticas identificadas
- [x] Integrações externas mapeadas com limitações conhecidas
- [x] Material pronto para consolidação no documento de arquitetura
