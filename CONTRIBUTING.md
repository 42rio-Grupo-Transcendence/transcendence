# Contribuindo com o CommonRoom

## Branches

- `main` — estável; **sem push direto**.
- Branches curtas por task: `e0-f02-pr-template`, `feat/...`, `fix/...`.
- Não use `homolog` como “ambiente e branch mágica” sem regra escrita. A CI também corre em `homolog`; promoção de imagens = Publish nessa branch (ou `main`) + `make homolog-up` com o SHA.

## Fluxo

1. Abra (ou use) uma **Issue** ligada à task do backlog (E0-F0x, etc.).
2. Crie a branch a partir de `main` atualizado.
3. Implemente; faça commits claros e focados.
4. Abra um **Pull Request** usando o template.
5. No PR, referencie a issue (`Closes #123` / `Fixes #123`).
6. Aguarde: CI verde (checks **Quality**, **Secret scan**, **Vuln scan**) + **pelo menos 1 review** de outra pessoa.
7. Só então faça o merge (squash ou merge, conforme o time decidir — documente a escolha aqui).

## CI (o que o PR precisa passar)

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Documentação: [`docs/07 - CI_GITHUB_ACTIONS.md`](docs/07%20-%20CI_GITHUB_ACTIONS.md).

O job **Quality** valida: `format:check`, `lint`, Prisma generate, **typecheck**, **migrate deploy** (Postgres na CI), `build`, `test` e os e2e `auth.db.e2e-spec.ts`, `clubs.db.e2e-spec.ts` e `club-members.db.e2e-spec.ts` no mesmo banco. Em paralelo, **Secret scan** corre Gitleaks (`docker run zricethezav/gitleaks:v8.24.0`; allowlist em `.gitleaks.toml`) e **Vuln scan** corre Trivy no filesystem.

Issues: templates em `.github/ISSUE_TEMPLATE/` (`task.md`, `bug.md`).

O job **Docker images** constrói as três imagens no runner em PRs (sem push ao GHCR). Se o PR alterar Dockerfiles, Compose ou entrypoints, valide também localmente:

```bash
make build    # ou make rebuild
make up
make test
```

## O que o PR deve dizer

- O que mudou e por quê.
- Como você testou (`make up`, `make test`, `make seed`, curl, etc.).
- Se a mudança afeta: **migrations**, **Docker/Compose**, **auth/cookies**, **CI/workflows**.

## Paths sensíveis

Alterações em auth, Prisma/migrations e `.github/workflows` exigem review de quem estiver no CODEOWNERS.

## Proteção de `main` (GitHub)

Configure no repositório (Settings → Rules / Branch protection): PR obrigatório, aprovação mínima, status check **Quality** obrigatório. Isso é configuração do GitHub, não um arquivo do repo.
