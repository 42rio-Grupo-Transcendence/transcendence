# CommonRoom — Migrations do Prisma na inicialização do container

**Última atualização:** 29/12/2026  
**Objetivo:** Explicar por que e como `prisma migrate deploy` roda antes do NestJS no container da API.  
**Dockerfile:** `infra/api/Dockerfile`  
**Operação:** [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md)  
**CI:** o job Quality também corre `migrate deploy` contra um Postgres de serviço — [`07 - CI_GITHUB_ACTIONS.md`](07%20-%20CI_GITHUB_ACTIONS.md)

---

## 1. Problema e solução

Sem migrate no start, um Postgres novo (volume vazio ou ambiente limpo) sobe **saudável**, mas **sem tabelas**. A API então falha em qualquer query.

**Solução:** no `CMD` da imagem da API:

```dockerfile
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node dist/main.js"]
```

- `migrate deploy` aplica SQLs pendentes registrados em `apps/api/prisma/migrations`.
- Só se retornar sucesso (`&&`) o Nest sobe.
- `exec` faz o Node virar PID 1 (sinais de stop/restart corretos).

`prisma generate` ocorre no **build** da imagem (`RUN`), não no start.

---

## 2. Conceitos

| Comando                         | Quando usar                       | Efeito                                                                |
| ------------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| `prisma migrate dev --name ...` | Dev no host, criando mudança nova | Gera SQL + aplica                                                     |
| `prisma migrate deploy`         | Container, CI, ambientes          | Só aplica migrations já commitadas                                    |
| `prisma generate`               | Build / install                   | Gera Prisma Client                                                    |
| `prisma db seed` / `make seed`  | Depois da stack no ar             | Insere dados de demo (`prisma/seed.ts`); **não** roda no `CMD` da API |

Histórico atual (exemplos):

```text
apps/api/prisma/migrations/
├── 20261015005604_init/
├── 20261016023624_add_user_auth_fields/
├── 20261016032545_add_sessions/
├── 20261220191853_add_club/
├── 20261228184909_add_club_member/
└── migration_lock.toml
```

O Prisma controla o que já rodou pela tabela `_prisma_migrations`.

**Migrations destrutivas:** dump **antes** de gerar SQL perigoso; não edite migrations já em `main`. Ritual e comandos: [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) secção **7.2**.

---

## 3. Fluxo no Compose

```text
make up
  → postgres healthy (pg_isready)
  → api start
       → migrate deploy  (DATABASE_URL → host postgres)
       → node dist/main.js
  → nginx (proxy /api)
```

`depends_on` com `condition: service_healthy` no serviço `postgres` reduz corrida “API antes do banco aceitar TCP”. Não substitui o migrate: healthcheck ≠ schema pronto.

`DATABASE_URL` no Compose aponta para o hostname **`postgres`**, não `localhost` nem `db`.

---

## 4. Arquivos envolvidos

### `apps/api/prisma.config.ts`

Exige `DATABASE_URL` ao carregar config. Por isso o Dockerfile injeta URL fictícia só no `RUN prisma generate`.

### `infra/api/Dockerfile`

1. Install + copy `apps/api`
2. `RUN … prisma generate`
3. `RUN … build`
4. `CMD … migrate deploy && exec node …`

A pasta `prisma/migrations` entra na imagem pelo `COPY apps/api`.

### `infra/docker-compose.yaml`

Serviço `api` com `env_file: infra/.env` e `DATABASE_URL` interpolada para `@postgres:5432`.

---

## 5. Validação rápida

Com a stack no ar:

```bash
make up
make test-api
docker compose -f infra/docker-compose.yaml --env-file infra/.env --project-directory . \
  exec -T postgres psql -U commonroom -d commonroom -c '\dt'
```

Esperado: tabelas de domínio (`User`, `Session`, `Club`, `ClubMember`) e `_prisma_migrations`.

### Teste isolado (opcional, sem apagar o volume do projeto)

1. Crie uma rede ou use `commonroom_net`.
2. Suba um Postgres de teste com a imagem `commonroom-postgres:dev` (ou outro container temporário) e senha conhecida.
3. `docker run --rm --network commonroom_net -e DATABASE_URL=... -e JWT_ACCESS_SECRET=... -e FRONTEND_ORIGIN=http://localhost:8080 commonroom-api:dev`
4. Confira nos logs a aplicação das migrations e o start do Nest.
5. Remova o container/volume de teste.

Não use `postgres:17` como referência obrigatória da documentação vigente: o serviço oficial do projeto é o build em `infra/postgres`.

---

## 6. Troubleshooting

| Sintoma                      | Causa provável              | Ação                                                 |
| ---------------------------- | --------------------------- | ---------------------------------------------------- |
| `P1001`                      | Host/`postgres` inacessível | `make ps`; health do postgres; mesma rede            |
| `P1000`                      | Senha/usuário errados       | Alinhar `infra/.env` com o volume (senha da 1ª init) |
| API em restart loop          | SQL de migration falhou     | `make logs` / logs do serviço `api`                  |
| Migrations “não encontradas” | Pasta não copiada na imagem | Conferir `COPY apps/api` no Dockerfile               |

---

## Histórico deste documento

| Data              | Mudança                                                             |
| ----------------- | ------------------------------------------------------------------- |
| (versão anterior) | Referências a `apps/api/Dockerfile`, serviço `db`, `postgres:17`    |
| 22/11/2026        | Alinhado a `infra/api/Dockerfile`, host `postgres` e Compose atual  |
| 22/11/2026        | Distinção migrate vs seed (`make seed` / `prisma db seed`)          |
| 23/11/2026        | Referência à CI (migrate deploy no job Quality)                     |
| 06/12/2026        | Ritual de migration destrutiva (link para o guia §7.2)              |
| 28/12/2026        | Migration `add_club` e tabela `Club` no schema vigente              |
| 29/12/2026        | Migration `add_club_member` e tabela `ClubMember` no schema vigente |
