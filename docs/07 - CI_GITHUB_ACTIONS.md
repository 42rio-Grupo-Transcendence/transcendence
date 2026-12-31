# CommonRoom — CI no GitHub Actions

**Última atualização:** 29/12/2026  
**Arquivo:** [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)  
**Operação local:** [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) · [`CONTRIBUTING.md`](../CONTRIBUTING.md)

---

## 1. Objetivo

Garantir, em todo push/PR para `main` e `homolog`, que o monorepo:

- instala dependências de forma reproduzível;
- passa formatação e lint;
- gera o Prisma Client e corre **typecheck** (`tsc --noEmit`);
- **aplica as migrations num PostgreSQL real e vazio**;
- compila (`pnpm build`);
- executa a suíte de testes atual (`pnpm test`);
- corre **e2e de auth, de clubes e de membros contra o Postgres** da CI (`auth.db.e2e-spec.ts`, `clubs.db.e2e-spec.ts`, `club-members.db.e2e-spec.ts`);
- corre **Gitleaks** no histórico Git (job paralelo **Secret scan**);
- corre **Trivy** no filesystem (job paralelo **Vuln scan**).

Há **um único workflow** (`CI`) com os jobs **Quality**, **Vuln scan**, **Secret scan**, **Docker images** (build no runner, sem registry) e **Publish images** (GHCR, só após Quality em push para `main`/`homolog`). O antigo `api-tests.yml` foi removido.

---

## 2. Quando dispara

```yaml
on:
  push:
    branches: [main, homolog]
  pull_request:
    branches: [main, homolog]
```

Branches de feature disparam a CI ao abrir (ou atualizar) um **Pull Request** para `main` ou `homolog`. Publish **não** corre em feature branches.

---

## 3. O que o job Quality faz

Runner: `ubuntu-24.04`.

| Etapa            | Comando / ação                                                                                                   | O que prova                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Checkout         | `actions/checkout@v4`                                                                                            | Código do commit no runner                                                   |
| pnpm + Node      | `pnpm/action-setup` + `setup-node` (Node 24, pnpm 10.34.7, cache)                                                | Ferramentas alinhadas ao repo                                                |
| Install          | `pnpm install --frozen-lockfile`                                                                                 | Lockfile consistente                                                         |
| Format           | `pnpm format:check`                                                                                              | Prettier sem reescrever na CI                                                |
| Lint             | `pnpm lint`                                                                                                      | oxlint / eslint dos pacotes                                                  |
| Generate         | `prisma generate`                                                                                                | Client gerado a partir do schema                                             |
| Typecheck        | `pnpm typecheck`                                                                                                 | `tsc --noEmit` (api + web)                                                   |
| Migrate          | `prisma migrate deploy`                                                                                          | SQL das migrations num Postgres **vazio**                                    |
| Build            | `pnpm build`                                                                                                     | API e web compilam                                                           |
| Test             | `pnpm test`                                                                                                      | Suites unitárias atuais passam                                               |
| Auth + clubs e2e | `pnpm --filter api test:e2e -- --runInBand auth.db.e2e-spec.ts clubs.db.e2e-spec.ts club-members.db.e2e-spec.ts` | Register/login, fluxo F01 de clubes e fluxo F02 de membros no Postgres da CI |

### Postgres na CI (`services`)

O job sobe um serviço **`postgres:16-alpine`** (imagem oficial) com:

- usuário / senha / DB: `ci` / `ci` / `commonroom`
- porta `5432` no runner
- healthcheck `pg_isready`

`DATABASE_URL` no job:

```text
postgresql://ci:ci@localhost:5432/commonroom
```

**Importante:** esse Postgres da CI **não** é a imagem custom `infra/postgres` (Alpine + entrypoint do projeto). Serve para validar **migrations** e os e2e de auth, clubes e membros de forma rápida e estável.

O step **Auth + clubs e2e** usa `AppModule` real (Prisma, `OriginGuard`, cookies). Env do step: `JWT_ACCESS_SECRET` de teste e `FRONTEND_ORIGIN=http://localhost:8080`. Emails/usernames são únicos por execução. O ficheiro `auth.e2e-spec.ts` (refresh com serviço simulado) **não** entra neste step. O e2e de clubes está descrito em [`09 - CLUBS.md`](09%20-%20CLUBS.md). O e2e de membros está descrito em [`10 - CLUB MEMBERS.md`](10%20-%20CLUB%20MEMBERS.md).

Localmente o e2e com banco precisa de `DATABASE_URL` apontando para um Postgres acessível (não o hostname Docker `postgres` no host). Sem banco, o ficheiro falha — esperado.

---

## 4. Job Vuln scan (Trivy)

Corre **em paralelo** com Quality (não depende do Postgres). Scan de **filesystem** do repo (`scan-type: fs`), sem puxar imagens do GHCR.

- Action `aquasecurity/trivy-action@v0.36.0` (prefixo `v`; não `:latest`).
- Binário Trivy `version: v0.70.0` (releases antigas, p.ex. `v0.65.0`, já não têm assets no GitHub — o install falha com exit 1 depois de “found version”).
- Severidade `CRITICAL,HIGH`; `ignore-unfixed: true`; `exit-code: '1'` (falha o job se houver finding com patch).
- Transitivas com patch na mesma major: `pnpm.overrides` na raiz com **`^`** (`body-parser`, `cross-spawn`, `multer`, `effect`, `es-toolkit`) e lockfile commitado. Não usar `>=` (o pnpm pode saltar de major).
- `.trivyignore` só para CVE pontual cuja correção é **major** (`CVE-2026-40345` / `deepmerge-ts` via Prisma). Não ignorar o lockfile nem o CRITICAL do `cross-spawn`.

## 5. Job Secret scan (Gitleaks)

Corre **em paralelo** com Quality (não depende do Postgres). Em todo push/PR do `on:`.

- Checkout com `fetch-depth: 0` (histórico completo).
- Imagem `zricethezav/gitleaks:v8.24.0` (`detect --source=/repo --verbose --redact`).
- Config: [`.gitleaks.toml`](../.gitleaks.toml) na raiz.

Allowlist actual: o placeholder `abc123def456` do README scaffold Nest (`?token=` no badge CircleCI), ficheiro já removido mas ainda no Git. **Não** alargar a allowlist a pastas inteiras.

Local:

```bash
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:v8.24.0 detect --source=/repo --verbose --redact
```

Não se usa `gitleaks/gitleaks-action` para evitar licença em repo privado.

---

## 6. Job Docker images

Depende de **Quality**. Constrói no runner, **sem** `docker push`:

- `commonroom-postgres:ci`
- `commonroom-api:ci`
- `commonroom-nginx:ci`

Corre também em **pull request**. Não substitui o job **Publish images**.

---

## 7. Publish images (GHCR)

Job **Publish images**: `needs: quality`. Só corre em **push** para `main` ou `homolog` (**não** em pull request — no PR o job aparece _Skipped_, e isso é esperado).

Constrói e envia as três imagens com a **mesma** tag (12 primeiros caracteres de `github.sha`):

```text
ghcr.io/<owner>/<repo>/commonroom-postgres:<tag>
ghcr.io/<owner>/<repo>/commonroom-api:<tag>
ghcr.io/<owner>/<repo>/commonroom-nginx:<tag>
```

O caminho no GHCR é forçado a **minúsculas**. Não se usa tag `:latest`.

Login: `GITHUB_TOKEN` com `permissions.packages: write` (org já autorizada). Ensaio validado: push em `feat/infra` → tag `27ff2e83daad`. O Publish **rotineiro** volta a ser só `main` / `homolog` (não deixar branches de feature no `if`).

`make up` **não** usa estas tags; usa imagens locais `commonroom-*:dev`.

Para **puxar** o trio: `infra/docker-compose.homolog.yaml` e `make homolog-up` (`IMAGE_TAG` = 12 chars do SHA no `infra/.env.homolog`). Detalhe operacional: [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) §6.1.

---

## 8. O que a CI **não** faz (de propósito)

| Item                            | Por quê                                             | Onde validar                   |
| ------------------------------- | --------------------------------------------------- | ------------------------------ |
| `docker compose up` completo    | Ambiente de avaliação/local é o Compose em `infra/` | `make up` + `make test`        |
| `make seed`                     | Dados de demo são opcionais                         | `make seed` após a stack no ar |
| Scan Trivy das **imagens** GHCR | Extra; o job Vuln scan é filesystem                 | Opcional                       |
| Compose homolog no **VPS**      | Host partilhado ainda não definido                  | Mesmo ritual `make homolog-up` |

Quality prova código e migrations. Dockerfiles são construídos no job **Docker images** (PRs) e no **Publish** (push `main`/`homolog`). Stack Compose completa continua a ser evidência local em PRs que mexem em `infra/`.

---

## 9. Testes verdes ≠ migrations “de mentira”

- `pnpm test` pode passar com **mocks** (sem falar com Postgres).
- `prisma migrate deploy` no service Postgres **prova** que o SQL versionado aplica num banco novo.
- os e2e `auth.db.e2e-spec.ts`, `clubs.db.e2e-spec.ts` e `club-members.db.e2e-spec.ts` provam register/login, o fluxo F01 de clubes e o fluxo F02 de membros no mesmo banco, **depois** do migrate.

Os steps existem por motivos diferentes; um não substitui o outro.

---

## 10. Proteção de branch (GitHub Settings)

A regra de “não mergear `main` sem CI verde” configura-se no GitHub (Branch protection / ruleset), não só no YAML.

Recomendado para `main`:

1. Exigir Pull Request
2. Exigir pelo menos 1 aprovação
3. Exigir o status check **Quality** (e, de preferência, **Secret scan** e **Vuln scan**)
4. Bloquear push direto

Ver também [`CONTRIBUTING.md`](../CONTRIBUTING.md).

---

## 11. Troubleshooting rápido

| Sintoma                                          | Causa comum                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `format:check` falha                             | Rodar `pnpm format` localmente e commitar                                                         |
| `migrate deploy` falha                           | Migration SQL inválida ou `DATABASE_URL` / service Postgres                                       |
| Service Postgres não sobe                        | Typos em `POSTGRES_PASSWORD` ou flags `--health-timeout` (espaço, sem `:`)                        |
| **Publish images** _Skipped_ no PR               | Esperado: o job só corre em push para `main` / `homolog`                                          |
| Publish falha no login / `docker push`           | Org/repo sem `GITHUB_TOKEN` a gravar packages; pedir a quem administra o repo                     |
| Testes passam, app quebra no Docker              | Validar com `make rebuild` / `make test`                                                          |
| **Secret scan** / Gitleaks exit 1                | Leak real ou falso positivo; allowlist **mínima** em `.gitleaks.toml`                             |
| **Vuln scan** / Trivy exit 1                     | CVE HIGH/CRITICAL com patch no lockfile; `pnpm.overrides` (mesma major) ou `.trivyignore` pontual |
| Vuln scan falha em “found version” / install.sh  | Action ou binário sem assets no GitHub; usar `trivy-action@v0.36.0` + `version: v0.70.0`          |
| Auth/clubs/members e2e falha com P1001 / conexão | `DATABASE_URL` e health do service Postgres; migrate tem de ter corrido                           |
| Auth/clubs/members e2e `403 Origin required`     | Header `Origin` = `FRONTEND_ORIGIN` do step (`http://localhost:8080`)                             |
| `homolog-up` lowercase / unauthorized            | `GHCR_PREFIX` minúsculas sem `/`; `IMAGE_TAG` = 12 chars reais; PAT se o package for privado      |
| Typecheck TS2835 `./auth` no contracts           | Imports relativos no pacote com extensão `.js` (`nodenext` na API)                                |

---

## Histórico deste documento

| Data       | Mudança                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| 23/11/2026 | Documentação do workflow único Quality; Postgres service + migrate; build de imagens **fora** do pipeline rotineiro |
| 06/12/2026 | Jobs Docker images e Publish (GHCR, tag SHA); publish não validado enquanto packages: write estiver bloqueado       |
| 06/12/2026 | Ligação Publish → Compose homolog (`make homolog-up`, IMAGE_TAG)                                                    |
| 06/12/2026 | Job Secret scan (Gitleaks v8.24.0) + typecheck no Quality; `.gitleaks.toml`                                         |
| 06/12/2026 | Auth e2e com Postgres no Quality; job Vuln scan (Trivy fs)                                                          |
| 06/12/2026 | Trivy: action `v0.36.0` + binário `v0.70.0` (assets de `v0.65.0` removidos no GitHub)                               |
| 06/12/2026 | `pnpm.overrides` para patches HIGH/CRITICAL; `.trivyignore` só `CVE-2026-40345`                                     |
| 06/12/2026 | GHCR validado (`packages: write` + pull homolog); Publish só `main`/`homolog`                                       |
| 28/12/2026 | E2e de clubes (`clubs.db.e2e-spec.ts`) no job Quality; override `es-toolkit`                                        |
| 29/12/2026 | E2e de membros (`club-members.db.e2e-spec.ts`) no job Quality                                                       |
