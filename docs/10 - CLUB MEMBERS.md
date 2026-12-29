# Membros e papéis de clubes — CommonRoom

> **Projeto:** CommonRoom (ft_transcendence)  
> **Escopo:** API da task E3-F02 (`ClubMember`, modalidades de entrada, papéis e permissões)  
> **Status:** API da F02 implementada; telas React ficam fora deste fecho  
> **Última revisão:** 29 de dezembro de 2026

## 1. Objetivo

A F02 liga cada usuário a um clube por uma linha em `ClubMember`. Essa linha guarda o papel (`OWNER`, `MODERATOR`, `MEMBER`) e o estado da filiação (`ACTIVE`, `PENDING`, `INVITED`, `BANNED`). A gestão do clube em si (criar, listar, editar, excluir) continua em [`09 - CLUBS.md`](09%20-%20CLUBS.md).

O frontend ainda não tem telas de clube: o fluxo demonstrável desta task é a API.

Fora deste documento:

- ciclos, checkpoints, propostas e enquetes — E3-F03 e E3-F04
- banimento (`BANNED` existe no enum; não há rota para banir)
- transferência de ownership

## 2. Modelo persistido

Schema: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma)  
Migration: `apps/api/prisma/migrations/20261228184909_add_club_member`

| Campo                     | Tipo                                           | Notas                                    |
| ------------------------- | ---------------------------------------------- | ---------------------------------------- |
| `id`                      | UUID                                           | chave primária                           |
| `clubId`                  | FK para `Club`                                 | `ON DELETE CASCADE`                      |
| `userId`                  | FK para `User`                                 | `ON DELETE CASCADE`                      |
| `role`                    | `OWNER` \| `MODERATOR` \| `MEMBER`             | papel no clube                           |
| `status`                  | `ACTIVE` \| `PENDING` \| `INVITED` \| `BANNED` | estado da filiação                       |
| `joinedAt`                | timestamp ou `null`                            | preenchido quando a pessoa fica `ACTIVE` |
| `createdAt` / `updatedAt` | timestamp                                      |                                          |

Há no máximo uma linha por `(clubId, userId)`. A migration também faz backfill: cada clube já existente ganha o owner como `OWNER` + `ACTIVE`.

Ao criar um clube, a API grava o owner na mesma transação: `role: OWNER`, `status: ACTIVE`.

## 3. Contratos compartilhados

Em [`packages/contracts/src/club.ts`](../packages/contracts/src/club.ts):

- `ClubRole` — `OWNER` \| `MODERATOR` \| `MEMBER`
- `ClubMemberStatus` — `ACTIVE` \| `PENDING` \| `INVITED` \| `BANNED`
- `ClubMember` — `id`, `clubId`, `userId`, `role`, `status`, `joinedAt`, `createdAt`, `updatedAt`

Datas saem em ISO-8601. `joinedAt` é `null` enquanto o estado for `PENDING` ou `INVITED`.

## 4. Visibilidade depois da F02

Com `ClubMember`, a leitura do interior segue a modalidade e o estado da filiação:

| Modalidade    | Lista                        | Detalhe                          | `rules`                           | `GET /members` |
| ------------- | ---------------------------- | -------------------------------- | --------------------------------- | -------------- |
| `PUBLIC`      | aparece                      | qualquer autenticado             | aberto                            | aberto         |
| `PRIVATE`     | aparece                      | vitrine para quem não é `ACTIVE` | só `ACTIVE`                       | só `ACTIVE`    |
| `INVITE_ONLY` | owner, `ACTIVE` ou `INVITED` | `404` para os demais             | só `ACTIVE` (`INVITED` vê `null`) | só `ACTIVE`    |

Membro removido ou que saiu perde o interior de `PRIVATE` e `INVITE_ONLY`. Em `PUBLIC`, `rules` e a lista de membros continuam visíveis.

## 5. Endpoints

Prefixo global: `/api`. Todas as rotas exigem cookie de sessão (`JwtAuthGuard`). `POST`, `PATCH` e `DELETE` passam pelo `OriginGuard`.

| Método   | Rota                                      | Sucesso                | Quem                                          |
| -------- | ----------------------------------------- | ---------------------- | --------------------------------------------- |
| `POST`   | `/api/clubs/:id/join`                     | `201` + `ClubMember`   | autenticado; regra depende da modalidade      |
| `GET`    | `/api/clubs/:id/members`                  | `200` + `ClubMember[]` | ver tabela de visibilidade                    |
| `GET`    | `/api/clubs/:id/requests`                 | `200` + `ClubMember[]` | owner ou moderator `ACTIVE`                   |
| `POST`   | `/api/clubs/:id/requests/:userId/approve` | `201` + `ClubMember`   | owner ou moderator `ACTIVE`                   |
| `POST`   | `/api/clubs/:id/requests/:userId/reject`  | `204`                  | owner ou moderator `ACTIVE`                   |
| `POST`   | `/api/clubs/:id/invites`                  | `201` + `ClubMember`   | owner ou moderator `ACTIVE`; só `INVITE_ONLY` |
| `GET`    | `/api/clubs/:id/invites`                  | `200` + `ClubMember[]` | owner ou moderator `ACTIVE`                   |
| `POST`   | `/api/clubs/:id/invites/accept`           | `201` + `ClubMember`   | o próprio convidado                           |
| `POST`   | `/api/clubs/:id/invites/decline`          | `204`                  | o próprio convidado                           |
| `POST`   | `/api/clubs/:id/leave`                    | `204`                  | membro `ACTIVE` que não é owner               |
| `DELETE` | `/api/clubs/:id/members/:userId`          | `204`                  | owner ou moderator `ACTIVE`                   |
| `PATCH`  | `/api/clubs/:id/members/:userId`          | `200` + `ClubMember`   | só o owner                                    |

`:id` e `:userId` precisam ser UUID (`ParseUUIDPipe`); senão `400`.

### Entrada

| Modalidade    | `POST /join`                               | Estado inicial | Quem conclui       |
| ------------- | ------------------------------------------ | -------------- | ------------------ |
| `PUBLIC`      | entra na hora                              | `ACTIVE`       | a própria pessoa   |
| `PRIVATE`     | cria pedido                                | `PENDING`      | owner ou moderator |
| `INVITE_ONLY` | `400` se já puder ver o clube; senão `404` | —              | o convite          |

- Join repetido em `ACTIVE` ou `PENDING` → `409`.
- Recusar um pedido apaga a linha; um novo join volta a criar `PENDING`.
- Convite: body `{ "userId": "<uuid>" }`. Só vale em `INVITE_ONLY`. O convidado passa a ver o clube com `rules: null` até aceitar.
- Aceitar o convite → `ACTIVE`. Recusar apaga a linha e o clube volta a `404`.

### Papéis

| Ação                                        | Owner | Moderator | Member |
| ------------------------------------------- | ----- | --------- | ------ |
| Editar ou excluir o clube                   | sim   | não       | não    |
| Listar, aprovar e recusar pedidos           | sim   | sim       | não    |
| Convidar e listar convites                  | sim   | sim       | não    |
| Remover `MEMBER`                            | sim   | sim       | não    |
| Remover `MODERATOR`                         | sim   | não       | não    |
| Promover ou rebaixar (`MODERATOR`/`MEMBER`) | sim   | não       | não    |
| Sair do clube                               | não   | sim       | sim    |

O owner não altera o próprio papel, não pode ser removido e não sai enquanto continuar dono (`409` no `leave`). `PATCH` de papel aceita só `MODERATOR` ou `MEMBER`.

As checagens ficam no service: `requireOwnerClub` para administração do clube e troca de papel; `requireStaffClub` para pedidos, convites e remoção.

### Erros frequentes

- Sem sessão → `401`.
- `POST`/`PATCH`/`DELETE` sem `Origin` válido → `403`.
- Clube `INVITE_ONLY` invisível → `404`.
- Membro comum em ação de staff, em clube visível → `403`.
- Pedido ou convite inexistente → `404`.
- Owner tentando sair → `409`.

## 6. Testes

Arquivo: [`apps/api/test/club-members.db.e2e-spec.ts`](../apps/api/test/club-members.db.e2e-spec.ts)

O e2e sobe o `AppModule` contra Postgres, cria quatro usuários próprios (owner, moderator, member, stranger) e cobre: owner já `ACTIVE` na criação; join público; pedido privado com aprovação e recusa; convite `INVITE_ONLY`; promoção a moderator; remoção e saída.

A CI corre este ficheiro no mesmo passo dos e2e de auth e de clubes. Localmente o Postgres precisa estar acessível em `localhost` (a porta `5432` não é publicada no Compose padrão):

```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api test:e2e -- --runInBand club-members.db.e2e-spec.ts
```

## 7. O que ainda não está nesta API

- Telas de membros, pedidos, convites e papéis
- Banimento
- Transferência de ownership
- Ciclos, checkpoints e enquetes
