# CommonRoom — Infraestrutura Docker

## 1. Objetivo

Documentar a containerização inicial do backend NestJS e do PostgreSQL do CommonRoom. O frontend React/Vite **ainda não está containerizado** nesta etapa.

O projeto utiliza um monorepo com pnpm, com a API em `apps/api`, o frontend em `apps/web` e um arquivo `compose.yaml` na raiz.

## 2. Conceitos essenciais

| Conceito       | Papel no CommonRoom                                                             |
| -------------- | ------------------------------------------------------------------------------- |
| Dockerfile     | Receita que descreve como construir a imagem do backend.                        |
| Imagem         | Artefato imutável de execução, por exemplo `commonroom-api:dev`.                |
| Container      | Instância de uma imagem em execução, por exemplo `commonroom-api`.              |
| Docker Compose | Declara e coordena os serviços `api` e `db`, suas redes, portas e variáveis.    |
| Volume         | Armazena dados do PostgreSQL independentemente do ciclo de vida dos containers. |
| Build          | Constrói uma imagem; não atualiza automaticamente containers existentes.        |

## 3. Arquitetura atual

```text
Host / WSL
├── localhost:3001 ──> container commonroom-api (NestJS, porta 3000)
└── localhost:5432 ──> container commonroom-db (PostgreSQL, porta 5432)
                         │
Rede Docker commonroom_default
    api ── DATABASE_URL com host `db` ──> db
                                           │
                                  volume commonroom_postgres_data
```

As portas estão publicadas apenas em `127.0.0.1`, para acesso local. O frontend continua sendo executado fora do Compose.

## 4. Dockerfile do backend

**Local:** `apps/api/Dockerfile`.

A imagem usa Node.js 24 sobre Debian Bookworm Slim. O processo de construção:

1. Instala `openssl` e `ca-certificates` na imagem-base, necessários para a compatibilidade do Prisma.
2. Habilita o Corepack para usar pnpm.
3. Copia os manifestos e o lockfile do monorepo para instalar dependências com `pnpm install --frozen-lockfile`.
4. Copia os arquivos da API.
5. Executa `prisma generate` para gerar o Prisma Client.
6. Compila o NestJS com `pnpm --filter api build`.
7. Inicia a aplicação compilada com Node.js, na porta 3000.

### Variável de ambiente durante o build

O `apps/api/prisma.config.ts` exige `DATABASE_URL` ao carregar a configuração. Embora `prisma generate` não precise acessar o banco, essa variável precisa existir. Por isso, durante **apenas esse comando de build**, foi utilizada uma URL PostgreSQL fictícia:

```dockerfile
RUN DATABASE_URL="postgresql://build:build@localhost:5432/commonroom" \
    pnpm --filter api exec prisma generate
```

A URL fictícia não é uma credencial de produção. A URL real é fornecida **na execução** do container pelo Compose.

### .dockerignore

O `.dockerignore` da raiz exclui, entre outros, `node_modules`, artefatos de build, arquivos `.git` e arquivos `.env`. Isso evita copiar dependências locais e credenciais para a imagem.

### Build manual

```bash
docker build -f apps/api/Dockerfile -t commonroom-api:dev .
```

O ponto final (`.`) indica que o contexto de build é a raiz do monorepo.

**Observação:** a imagem atual é voltada à validação funcional. Uma futura otimização pode usar multi-stage build e instalar somente dependências necessárias em produção.

## 5. Docker Compose

**Local:** `compose.yaml`, na raiz do repositório.

O projeto Compose usa o nome `commonroom`, configurado por:

```yaml
name: commonroom
```

### Serviço `db`

- Imagem: `postgres:17`.
- Container: `commonroom-db`.
- Usuário e banco: `commonroom`.
- Senha: fornecida pela variável `POSTGRES_PASSWORD` no `.env` da raiz.
- Porta local: `127.0.0.1:5432:5432`.
- Healthcheck: `pg_isready -U commonroom -d commonroom`.
- Volume: `commonroom_postgres_data` montado em `/var/lib/postgresql/data`.

### Serviço `api`

- Imagem construída a partir de `apps/api/Dockerfile`, com tag `commonroom-api:dev`.
- Container: `commonroom-api`.
- Porta local: `127.0.0.1:3001:3000`.
- Variáveis adicionais carregadas de `apps/api/.env`.
- `DATABASE_URL` sobrescrita pelo Compose para apontar ao host `db`.
- `depends_on` com `condition: service_healthy`, para aguardar o banco.
- Política de reinicialização: `unless-stopped`.

Trecho conceitual da configuração da API:

```yaml
api:
  build:
    context: .
    dockerfile: apps/api/Dockerfile
  image: commonroom-api:dev
  container_name: commonroom-api
  ports:
    - '127.0.0.1:3001:3000'
  env_file:
    - ./apps/api/.env
  environment:
    DATABASE_URL: postgresql://commonroom:${POSTGRES_PASSWORD}@db:5432/commonroom
  depends_on:
    db:
      condition: service_healthy
  restart: unless-stopped
```

**Atenção:** esse formato de URL pressupõe uma senha compatível com URL. Caracteres reservados devem ser codificados corretamente. O `.env` não deve ser versionado nem compartilhado.

### Volume persistente

O volume foi recriado durante a padronização dos nomes do projeto. A configuração final esperada é:

```yaml
volumes:
  postgres_data:
    name: commonroom_postgres_data
```

O Compose gerencia o volume, que persiste após `docker compose down` normal. **`docker compose down -v` remove volumes e pode causar perda de dados.**

## 6. Como executar

Pré-requisitos: Docker com suporte a Compose, arquivo `.env` da raiz com `POSTGRES_PASSWORD`, arquivo `apps/api/.env` e dependências/arquivos do monorepo presentes.

Na raiz do projeto:

```bash
# Validar a configuração sem imprimir variáveis sensíveis
docker compose config --quiet

# Construir a imagem da API e iniciar os serviços
docker compose up -d --build

# Conferir os serviços
docker compose ps

# Acompanhar logs
docker compose logs -f api
```

Testar a API:

```bash
curl http://localhost:3001/api/health
curl http://localhost:3001/api/users
```

A rota de saúde deve responder com `{"status":"ok","service":"commonroom-api"}`. A rota de usuários deve retornar uma lista JSON, possivelmente vazia em um banco recém-criado.

Para parar e remover os containers **sem remover o volume**:

```bash
docker compose down
```

## 7. Banco de dados e migrations

O Prisma usa PostgreSQL. Em um banco novo, é necessário aplicar as migrations existentes antes de consultar tabelas da aplicação.

Com o PostgreSQL acessível na porta local 5432 e o arquivo `apps/api/.env` configurado para o ambiente WSL:

```bash
pnpm --filter api exec prisma migrate deploy
```

Esse comando aplica migrations existentes; ele não cria uma nova migration.

Em uma implantação futura, a execução das migrations deve ser incorporada ao procedimento de deploy de forma controlada.

## 8. Problemas encontrados e soluções

| Sintoma                                                                    | Causa                                                            | Solução adotada                                                                          |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `Missing required environment variable: DATABASE_URL` no `prisma generate` | O Prisma exige a variável ao carregar sua configuração no build. | URL fictícia somente no comando de geração.                                              |
| Aviso sobre `libssl/openssl`                                               | Bibliotecas ausentes na imagem Debian Slim.                      | Instalar OpenSSL e certificados antes de gerar o Prisma Client.                          |
| `P1000 Authentication failed`                                              | Credenciais de conexão inválidas para o banco.                   | Usar as credenciais corretas e o host `db` dentro da rede Docker.                        |
| `container name already in use`                                            | Um container anterior ainda reservava o nome.                    | Inspecionar e remover apenas o container obsoleto.                                       |
| Erro YAML `mapping key image already defined`                              | `api` foi indentado dentro de `db`.                              | Alinhar `api` e `db` sob `services`.                                                     |
| Aviso de volume pertencente a outro projeto                                | O Compose passou de `transcendence` para `commonroom`.           | Recriar um volume com nome padronizado, conforme decisão de descartar os dados de teste. |
| `port 3001 is already allocated`                                           | Container anterior ocupava a porta.                              | Remover o container antigo antes de iniciar o novo projeto.                              |

## 9. Decisões e próximos passos

**Decisões atuais:** manter uma arquitetura simples com dois serviços no Compose; desenvolver localmente com WSL quando conveniente; usar uma imagem própria para a API e a imagem oficial do PostgreSQL; preservar os dados por volume; não adicionar infraestrutura complexa desnecessária.

**Próximos passos:** containerizar o frontend React/Vite usando build estático e Nginx; configurar proxy `/api` para o serviço NestJS; validar os três serviços juntos; revisar o Dockerfile do backend para reduzir a imagem; definir o processo de deploy e de migrations.

---

_Documentação baseada nas configurações e nos testes realizados durante a implementação inicial. Conferir os arquivos versionados no repositório caso alguma configuração tenha sido alterada posteriormente._
