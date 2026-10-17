Aqui está a documentação reescrita, direta e objetiva, ideal para ser salva como `docs/infraestrutura-dockerfile-api.md`:

```markdown
# CommonRoom — Infraestrutura Docker (Backend & Banco de Dados)

> **Escopo:** Documentação do processo de containerização da API NestJS e do banco de dados PostgreSQL. O frontend React/Vite roda fora dos containers nesta etapa de desenvolvimento.

---

## 1. Visão Geral da Arquitetura

Nesta etapa da infraestrutura, a API e o PostgreSQL rodam em containers isolados conectados pela rede interna do Docker Compose (`commonroom_default`). 

As portas são expostas localmente apenas no endereço de loopback (`127.0.0.1`) para segurança.

```text
Host / WSL (Desenvolvimento Local)
├── http://localhost:3001 ──> container commonroom-api (NestJS, porta 3000)
└── localhost:5432       ──> container commonroom-db  (PostgreSQL 17, porta 5432)
                                   │
Rede Docker Interna (commonroom_default)
    api ── DATABASE_URL (host: `db`) ──> db
                                          │
                                   Volume `commonroom_postgres_data`

```

---

## 2. Termos e Conceitos

| Termo | Função no Projeto |
| --- | --- |
| **Dockerfile** | Instruções de build da imagem da API NestJS (`apps/api/Dockerfile`). |
| **Imagem (`commonroom-api:dev`)** | Pacote imutável da aplicação backend pronta para execução. |
| **Container (`commonroom-api`)** | Instância em execução da imagem da API. |
| **Docker Compose** | Gerenciador que orquestra e conecta os serviços `api` e `db`. |
| **Volume (`commonroom_postgres_data`)** | Armazenamento persistente do PostgreSQL mantido fora dos containers. |

---

## 3. Dockerfile do Backend (`apps/api/Dockerfile`)

A imagem base é construída sobre **Node.js 24** (Debian Bookworm Slim) utilizando as dependências do monorepo pnpm.

### Etapas do Build

1. **Dependências do SO:** Instala `openssl` e `ca-certificates` (requisitos do Prisma ORM).
2. **Gerenciador de Pacotes:** Habilita o Corepack para utilizar a versão correta do `pnpm`.
3. **Instalação de Módulos:** Copia manifestos e lockfiles da raiz para rodar `pnpm install --frozen-lockfile`.
4. **Prisma Client:** Executa o `prisma generate` para gerar as tipagens do banco.
5. **Compilação:** Executa o build da API com `pnpm --filter api build`.
6. **Inicialização:** Inicia a API compilada com Node.js na porta interna `3000`.

### Variável Temporária no Build

O utilitário `prisma.config.ts` valida a presença da variável `DATABASE_URL` ao carregar as configurações. Como o comando `prisma generate` não se conecta ao banco de dados durante o build da imagem, é injetada uma URL fictícia estritamente para essa etapa:

```dockerfile
RUN DATABASE_URL="postgresql://build:build@localhost:5432/commonroom" \
    pnpm --filter api exec prisma generate

```

> **Nota:** A conexão real é fornecida em tempo de execução via `compose.yaml`.

### Build Manual via Terminal

Para gerar a imagem manualmente a partir da **raiz do monorepo**:

```bash
docker build -f apps/api/Dockerfile -t commonroom-api:dev .

```

---

## 4. Configuração do Docker Compose (`compose.yaml`)

O arquivo `compose.yaml` fica na raiz do repositório e utiliza o nome de projeto `commonroom`:

```yaml
name: commonroom

services:
  db:
    image: postgres:17
    container_name: commonroom-db
    restart: unless-stopped
    environment:
      POSTGRES_USER: commonroom
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?Defina POSTGRES_PASSWORD no arquivo .env}
      POSTGRES_DB: commonroom
    ports:
      - '127.0.0.1:5432:5432'
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U commonroom -d commonroom']
      interval: 5s
      timeout: 5s
      retries: 5
    volumes:
      - postgres_data:/var/lib/postgresql/data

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

volumes:
  postgres_data:
    name: commonroom_postgres_data

```

### Principais Pontos da Configuração

* **Ordem de Subida (`depends_on`):** A API aguarda o container do banco retornar o status `service_healthy` pelo `healthcheck` antes de iniciar.
* **Rede Interna:** O Compose conecta a API ao banco alterando o host da `DATABASE_URL` para o nome do serviço (`db:5432`).
* **Persistência do Banco:** O volume nomeado `commonroom_postgres_data` preserva todos os dados inseridos mesmo ao encerrar os containers.

---

## 5. Como Executar e Testar

### Pré-requisitos

* Docker Engine e Docker Compose instalados.
* Arquivo `.env` criado na raiz contendo `POSTGRES_PASSWORD`.
* Arquivo `apps/api/.env` configurado.

### Comandos de Operação (Executar na raiz)

```bash
# Validar arquivo de configuração
docker compose config --quiet

# Construir imagens e subir os containers em background
docker compose up -d --build

# Verificar estado dos serviços
docker compose ps

# Visualizar logs em tempo real da API
docker compose logs -f api

# Parar os containers (mantém os dados salvos)
docker compose down

```

### Testando os Endpoints

Com os serviços ativos, valide no terminal:

```bash
# Healthcheck
curl http://localhost:3001/api/health
# Retorno esperado: {"status":"ok","service":"commonroom-api"}

# Endpoint de Usuários
curl http://localhost:3001/api/users
# Retorno esperado: [] (array JSON)

```

---

## 6. Sincronização de Banco de Dados e Migrations

Para sincronizar a estrutura do banco local recém-criado com os schemas do Prisma, aplique as migrations via terminal a partir da máquina host:

```bash
pnpm --filter api exec prisma migrate deploy

```

> **Atenção:** O comando `prisma migrate deploy` apenas **aplica** migrations existentes no repositório. Não utilize `prisma migrate dev` dentro de ambientes contêineres sem necessidade.

```

```