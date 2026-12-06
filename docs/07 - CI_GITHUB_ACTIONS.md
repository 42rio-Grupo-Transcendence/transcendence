# CommonRoom — CI no GitHub Actions

**Última atualização:** 06/12/2026  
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
- corre **Gitleaks** no histórico Git (job paralelo **Secret scan**).

Há **um único workflow** (`CI`) com os jobs **Quality**, **Secret scan**, **Docker images** (build no runner, sem registry) e **Publish images** (GHCR, só após Quality em push para `main`/`homolog`). O antigo `api-tests.yml` foi removido.

---

## 2. Quando dispara

```yaml
on:
  push:
    branches: [main, homolog]
  pull_request:
    branches: [main, homolog]
```

Branches de feature disparam a CI ao abrir (ou atualizar) um **Pull Request** para `main` ou `homolog`. O `on.push.branches` no YAML pode incluir uma branch de trabalho (ex.: `feat/infra`) só para ensaiar jobs no push; o Publish continua limitado a `main` / `homolog`.

---

## 3. O que o job Quality faz

Runner: `ubuntu-24.04`.

| Etapa       | Comando / ação                                                    | O que prova                               |
| ----------- | ----------------------------------------------------------------- | ----------------------------------------- |
| Checkout    | `actions/checkout@v4`                                             | Código do commit no runner                |
| pnpm + Node | `pnpm/action-setup` + `setup-node` (Node 24, pnpm 10.34.7, cache) | Ferramentas alinhadas ao repo             |
| Install     | `pnpm install --frozen-lockfile`                                  | Lockfile consistente                      |
| Format      | `pnpm format:check`                                               | Prettier sem reescrever na CI             |
| Lint        | `pnpm lint`                                                       | oxlint / eslint dos pacotes               |
| Generate    | `prisma generate`                                                 | Client gerado a partir do schema          |
| Typecheck   | `pnpm typecheck`                                                  | `tsc --noEmit` (api + web)                |
| Migrate     | `prisma migrate deploy`                                           | SQL das migrations num Postgres **vazio** |
| Build       | `pnpm build`                                                      | API e web compilam                        |
| Test        | `pnpm test`                                                       | Suites atuais passam                      |

### Postgres na CI (`services`)

O job sobe um serviço **`postgres:16-alpine`** (imagem oficial) com:

- usuário / senha / DB: `ci` / `ci` / `commonroom`
- porta `5432` no runner
- healthcheck `pg_isready`

`DATABASE_URL` no job:

```text
postgresql://ci:ci@localhost:5432/commonroom
```

**Importante:** esse Postgres da CI **não** é a imagem custom `infra/postgres` (Alpine + entrypoint do projeto). Serve só para validar **migrations** de forma rápida e estável.

---

## 4. Job Secret scan (Gitleaks)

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

## 5. Job Docker images

Depende de **Quality**. Constrói no runner, **sem** `docker push`:

- `commonroom-postgres:ci`
- `commonroom-api:ci`
- `commonroom-nginx:ci`

Corre também em **pull request**. Não substitui o job **Publish images**.

---

## 6. Publish images (GHCR)

Job **Publish images**: `needs: quality`. Só corre em **push** para `main` ou `homolog` (**não** em pull request — no PR o job aparece _Skipped_, e isso é esperado).

Constrói e envia as três imagens com a **mesma** tag (12 primeiros caracteres de `github.sha`):

```text
ghcr.io/<owner>/<repo>/commonroom-postgres:<tag>
ghcr.io/<owner>/<repo>/commonroom-api:<tag>
ghcr.io/<owner>/<repo>/commonroom-nginx:<tag>
```

O caminho no GHCR é forçado a **minúsculas**. Não se usa tag `:latest`.

Login: `GITHUB_TOKEN` com `permissions.packages: write`.  
Se o job falhar em `login` / `push`, a organização ainda não autorizou o token a gravar packages — isso **não** se resolve no YAML. Até essa permissão existir, o fluxo F04 está **implementado no workflow** mas **não validado** no registry.

`make up` **não** usa estas tags; usa imagens locais `commonroom-*:dev`.

Para **puxar** o trio: `infra/docker-compose.homolog.yaml` e `make homolog-up` (`IMAGE_TAG` = esses 12 caracteres no `infra/.env.homolog`). Sem `packages: write` o Publish (e o pull) não fecham; o esqueleto F05 já está no repo. Detalhe operacional: [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) §6.1.

---

## 7. O que a CI **não** faz (de propósito)

| Item                                      | Por quê                                             | Onde validar                   |
| ----------------------------------------- | --------------------------------------------------- | ------------------------------ |
| `docker compose up` completo              | Ambiente de avaliação/local é o Compose em `infra/` | `make up` + `make test`        |
| `make seed`                               | Dados de demo são opcionais                         | `make seed` após a stack no ar |
| Testes e2e com banco real (auth completo) | Muitas suites ainda usam mocks                      | Evolução futura                |
| Deploy em homolog/VPS                     | Precisa de host + pull das tags GHCR                | Task E0-F05                    |

Quality prova código e migrations. Dockerfiles são construídos no job **Docker images** (PRs) e no **Publish** (push `main`/`homolog`). Stack Compose completa continua a ser evidência local em PRs que mexem em `infra/`.

---

## 8. Testes verdes ≠ migrations “de mentira”

- `pnpm test` pode passar com **mocks** (sem falar com Postgres).
- `prisma migrate deploy` no service Postgres **prova** que o SQL versionado aplica num banco novo.

Os dois steps existem por motivos diferentes; um não substitui o outro.

---

## 9. Proteção de branch (GitHub Settings)

A regra de “não mergear `main` sem CI verde” configura-se no GitHub (Branch protection / ruleset), não só no YAML.

Recomendado para `main`:

1. Exigir Pull Request
2. Exigir pelo menos 1 aprovação
3. Exigir o status check **Quality** (e, de preferência, **Secret scan**)
4. Bloquear push direto

Ver também [`CONTRIBUTING.md`](../CONTRIBUTING.md).

---

## 10. Troubleshooting rápido

| Sintoma                                | Causa comum                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `format:check` falha                   | Rodar `pnpm format` localmente e commitar                                     |
| `migrate deploy` falha                 | Migration SQL inválida ou `DATABASE_URL` / service Postgres                   |
| Service Postgres não sobe              | Typos em `POSTGRES_PASSWORD` ou flags `--health-timeout` (espaço, sem `:`)    |
| **Publish images** _Skipped_ no PR     | Esperado: o job só corre em push para `main` / `homolog`                      |
| Publish falha no login / `docker push` | Org/repo sem `GITHUB_TOKEN` a gravar packages; pedir a quem administra o repo |
| Testes passam, app quebra no Docker    | Validar com `make rebuild` / `make test`                                      |
| **Secret scan** / Gitleaks exit 1      | Leak real ou falso positivo; allowlist **mínima** em `.gitleaks.toml`         |
| Typecheck TS2835 `./auth` no contracts | Imports relativos no pacote com extensão `.js` (`nodenext` na API)            |

---

## Histórico deste documento

| Data       | Mudança                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| 23/11/2026 | Documentação do workflow único Quality; Postgres service + migrate; build de imagens **fora** do pipeline rotineiro |
| 06/12/2026 | Jobs Docker images e Publish (GHCR, tag SHA); publish não validado enquanto packages: write estiver bloqueado       |
| 06/12/2026 | Ligação Publish → Compose homolog (`make homolog-up`, IMAGE_TAG)                                                    |
| 06/12/2026 | Job Secret scan (Gitleaks v8.24.0) + typecheck no Quality; `.gitleaks.toml`                                         |
