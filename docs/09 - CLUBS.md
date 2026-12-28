# Gestão de clubes — CommonRoom

> **Projeto:** CommonRoom (ft_transcendence)  
> **Escopo:** API da task E3-F01 (criar, listar, abrir, editar e excluir clubes)  
> **Status:** API da F01 implementada; telas React e membership (F02) ficam fora deste fecho  
> **Última revisão:** 28 de dezembro de 2026

## 1. Objetivo

A F01 faz o clube existir como recurso persistente, com dono, modalidade de privacidade e regras de administração no servidor. O frontend ainda não tem telas de clube: o fluxo demonstrável desta task é a API.

Fora deste documento:

- entrada, pedido, convite e papéis (`ClubMember`) — E3-F02
- ciclos, checkpoints, propostas e enquetes — E3-F03 e E3-F04
- catálogo de obras — E2

## 2. Modelo persistido

Schema: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma)  
Migration: `apps/api/prisma/migrations/20261220191853_add_club`

| Campo                     | Tipo                                   | Notas                                  |
| ------------------------- | -------------------------------------- | -------------------------------------- |
| `id`                      | UUID                                   | chave primária                         |
| `name`                    | string                                 | 3 a 80 caracteres na API               |
| `slug`                    | string única                           | gerado pelo servidor a partir do nome  |
| `description`             | string                                 | até 500 caracteres                     |
| `language`                | string                                 | 2 a 16 caracteres                      |
| `rules`                   | string                                 | até 2000 caracteres; interior do clube |
| `privacy`                 | `PUBLIC` \| `PRIVATE` \| `INVITE_ONLY` | default `PUBLIC`                       |
| `ownerId`                 | FK para `User`                         | `ON DELETE RESTRICT`                   |
| `createdAt` / `updatedAt` | timestamp                              | `updatedAt` muda no `PATCH`            |

`User.ownedClubs` é a relação inversa. Apagar a conta do owner **não** apaga o clube.

## 3. Contratos compartilhados

Em [`packages/contracts/src/club.ts`](../packages/contracts/src/club.ts):

- `ClubCard` — vitrine: `id`, `name`, `slug`, `description`, `language`, `privacy`, `ownerId`, `createdAt`, `updatedAt`
- `Club` — vitrine + `rules: string | null`
- `CreateClubData` / `UpdateClubData`

Datas saem em ISO-8601. `ownerId` **não** entra no body: o dono é o usuário da sessão.

## 4. Endpoints

Prefixo global: `/api`. Todas as rotas de clube exigem cookie de sessão (`JwtAuthGuard`). `POST`, `PATCH` e `DELETE` passam pelo `OriginGuard` (métodos de leitura não).

| Método   | Rota                          | Sucesso              | Quem                                    |
| -------- | ----------------------------- | -------------------- | --------------------------------------- |
| `POST`   | `/api/clubs`                  | `201` + `Club`       | qualquer autenticado; vira owner        |
| `GET`    | `/api/clubs`                  | `200` + `ClubCard[]` | autenticado                             |
| `GET`    | `/api/clubs/:id`              | `200` + `Club`       | autenticado, se puder descobrir o clube |
| `PATCH`  | `/api/clubs/:id`              | `200` + `Club`       | só o owner                              |
| `DELETE` | `/api/clubs/:id?confirm=true` | `204`                | só o owner, com confirmação             |

`:id` precisa ser UUID (`ParseUUIDPipe`); senão `400`.

### Privacidade na leitura

| Modalidade    | Lista         | Detalhe para quem não é owner |
| ------------- | ------------- | ----------------------------- |
| `PUBLIC`      | aparece       | vitrine + `rules`             |
| `PRIVATE`     | aparece       | vitrine + `rules: null`       |
| `INVITE_ONLY` | só o owner vê | `404`                         |

O owner sempre vê os próprios clubes e as regras. Sem `ClubMember`, o único “de dentro” é o owner. Pedido de entrada em clube privado é F02.

### Administração

- `PATCH` é parcial. Body vazio → `400`. Se o nome mudar, o slug é recalculado.
- Estranho em clube visível (`PUBLIC`/`PRIVATE`) que tenta `PATCH` ou `DELETE` → `403`.
- Estranho em `INVITE_ONLY` alheio → `404` (não confirma que o clube existe).
- `DELETE` sem `confirm=true` → `400`; o clube permanece.
- Sem sessão → `401`. `POST`/`PATCH`/`DELETE` sem `Origin` válido → `403` (`Origin required` ou `Origin not allowed`).

## 5. Testes

Arquivo: [`apps/api/test/clubs.db.e2e-spec.ts`](../apps/api/test/clubs.db.e2e-spec.ts)

O e2e sobe o `AppModule` contra Postgres, cria dois usuários próprios (não usa o seed) e cobre criação das três modalidades, lista/detalhe, edição, recusa de administração por estranho e exclusão confirmada.

A CI corre este ficheiro no mesmo passo do e2e de auth. Localmente o Postgres precisa estar acessível em `localhost` (a porta `5432` não é publicada no Compose padrão):

```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api test:e2e -- --runInBand clubs.db.e2e-spec.ts
```

## 6. O que ainda não está nesta API

- Telas de criar, ver, editar e o diálogo de confirmação da exclusão
- `ClubMember`, papéis Owner/Moderator/Member e modalidades de entrada
- Ciclos, checkpoints e enquetes
