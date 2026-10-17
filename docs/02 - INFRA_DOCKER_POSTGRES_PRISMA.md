# CommonRoom — Guia de Infraestrutura Local: Docker Compose, PostgreSQL e Prisma

> **Objetivo:** Orientar a equipe no gerenciamento, execução e diagnóstico da camada de banco de dados do CommonRoom em ambiente de desenvolvimento local.
>
> **Escopo:** Mapeamento da infraestrutura local já implementada e testada. Não abrange configurações de produção.

---

## 1. Visão Geral da Arquitetura Local

O CommonRoom é estruturado em um monorepositório pnpm contendo uma API em **NestJS**, uma interface em **React + Vite** e um banco de dados **PostgreSQL 17** em container via **Docker Compose**. O **Prisma ORM 6** gerencia modelos, migrations e a camada de acesso a dados tipada.

```text
Navegador / React + Vite (localhost:5173)
           │ Requisições /api (proxy Vite)
           ▼
NestJS API (localhost:3000; prefixo /api)
           │
           ├── GET /api/health
           │
           └── GET /api/users
                     │
                     ▼
               UsersController
                     │
                     ▼
                UsersService
                     │
                     ▼
               PrismaService
                     │
                     ▼
             Prisma Client (v6)
                     │ DATABASE_URL
                     ▼
        PostgreSQL 17 (container commonroom-db)
                     │
                     ▼
         Volume Docker postgres_data

```

### Divisão de Responsabilidades

* **Docker Compose:** Orquestra o serviço de banco de dados em desenvolvimento.
* **PostgreSQL 17:** Persiste a base de dados relacional.
* **Prisma Schema:** Concentra a declaração das entidades e modelos de dados.
* **Prisma Migrate:** Gerencia e aplica o histórico de alterações relacionais via arquivos SQL versionados.
* **Prisma Client:** Prover a interface tipada de consultas para o backend.
* **NestJS:** Camada de API responsável por expor os endpoints e isolar a regra de negócio.

---

## 2. Pré-requisitos

* Git configurado com acesso ao repositório.
* **Node.js** e **pnpm** (versões de referência: Node `v24.22.0` e pnpm `10.34.7`).
* **Docker Engine** e **Docker Compose v2** (Ambiente de referência: WSL2 / Ubuntu + Docker Desktop com integração ativa).
* Disponibilidade das portas locais: **5432** (PostgreSQL), **3000** (NestJS API) e **5173** (Vite Dev Server).

Comandos para validação de ambiente:

```bash
node --version
pnpm --version
docker --version
docker compose version
docker ps

```

---

## 3. Estrutura de Arquivos de Infraestrutura

```text
CommonRoom/
├── compose.yaml                      # Configuração do Docker Compose
├── .env                              # Variáveis de ambiente da raiz (Docker) [NÃO VERSIONAR]
├── .env.example                      # Template de variáveis da raiz [VERSIONAR]
├── package.json                      # Workspace pnpm e scripts raiz
├── pnpm-workspace.yaml
├── apps/
│   ├── api/
│   │   ├── .env                      # Variáveis de ambiente da API (Prisma/NestJS) [NÃO VERSIONAR]
│   │   ├── .env.example              # Template de variáveis da API [VERSIONAR]
│   │   ├── prisma.config.ts          # Configurações do Prisma 6
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Schema declarativo do banco
│   │   │   └── migrations/           # Histórico de alterações SQL
│   │   └── src/
│   │       ├── prisma/               # PrismaModule e PrismaService
│   │       └── users/                # Exemplo de fluxo de dados (Module, Controller, Service)
│   └── web/                          # Aplicação Frontend (React + Vite)
└── docs/                             # Documentação técnica

```

---

## 4. Servidor de Banco de Dados (Docker Compose)

O arquivo `compose.yaml` na raiz especifica a execução do serviço de banco `db`:

```yaml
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
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U commonroom -d commonroom']
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:

```

### Detalhes de Configuração

| Parâmetro | Finalidade |
| --- | --- |
| `postgres:17` | Imagem oficial da distribuição PostgreSQL na versão 17. |
| `container_name` | Define a identificação do container como `commonroom-db`. |
| `127.0.0.1:5432:5432` | Expõe a porta do PostgreSQL restrita ao `localhost` do host por segurança. |
| `postgres_data` | Volume nomeado gerenciado pelo Docker que garante a persistência dos dados. |
| `healthcheck` | Valida se o serviço PostgreSQL está pronto para aceitar conexões. |

> **Atenção:** Se a porta **5432** já estiver em uso no seu sistema operacional, edite o mapeamento no `compose.yaml` para mapear outra porta do host (ex: `'127.0.0.1:5433:5432'`) e atualize o `DATABASE_URL` local correspondente.

### Operação do Container

Comandos executados na **raiz do projeto**:

```bash
docker compose up -d          # Inicia o PostgreSQL em background
docker compose ps             # Exibe o status e o healthcheck do container
docker compose logs -f db     # Exibe os logs em tempo real do banco de dados
docker compose stop           # Interrompe a execução sem apagar containers
docker compose down           # Remove containers e redes mantendo o volume de dados

```

> 🛑 **Importante:** Evite utilizar `docker compose down -v` na rotina diária. O parâmetro `-v` apaga o volume `postgres_data` e destrói todos os dados salvos localmente.

### Acesso via Terminal (`psql`)

```bash
docker compose exec db psql -U commonroom -d commonroom

```

Comandos úteis dentro do shell `psql`:

```sql
\dt                                      -- Lista as tabelas criadas
SELECT * FROM "User";                    -- Consulta a tabela User (exige aspas)
\q                                       -- Sai do prompt psql

```

---

## 5. Variáveis de Ambiente e Credenciais

A aplicação separa o escopo de variáveis em **dois arquivos `.env` diferentes**:

| Arquivo | Contexto de Uso | Variáveis Necessárias |
| --- | --- | --- |
| `.env` (Raiz) | Utilizado pelo Docker Compose | `POSTGRES_PASSWORD` |
| `apps/api/.env` | Utilizado pelo NestJS e Prisma CLI local | `DATABASE_URL` |

### Exemplo de Configuração Local

**Arquivo `.env` na raiz:**

```dotenv
POSTGRES_PASSWORD=sua_senha_local_aqui

```

**Arquivo `apps/api/.env`:**

```dotenv
DATABASE_URL="postgresql://commonroom:sua_senha_local_aqui@localhost:5432/commonroom?schema=public"

```

*Nota: Se a sua senha contiver caracteres especiais (como `@`, `#`, `/`, `%`), eles precisam ser convertidos em URL Encoding no `DATABASE_URL` (exemplo: `@` torna-se `%40`).*

---

## 6. Prisma ORM: Schemas e Migrations

A API utiliza o **Prisma 6.19.3**.

### Schema Inicial (`apps/api/prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid())
  username  String   @unique
  createdAt DateTime @default(now())
}

```

### Configuração `apps/api/prisma.config.ts`

```typescript
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});

```

### Comandos do Prisma CLI

Executados a partir do diretório `apps/api` (ou via `pnpm --filter api exec ...` na raiz):

```bash
pnpm exec prisma validate                 # Valida a sintaxe do schema.prisma
pnpm exec prisma migrate status           # Verifica pendências e sincronização
pnpm exec prisma migrate dev --name init  # Aplica alterações de schema e gera uma nova migration
pnpm exec prisma migrate deploy           # Aplica migrations pendentes no ambiente sem criar arquivos
pnpm exec prisma generate                 # Atualiza a tipagem do Prisma Client

```

---

## 7. Integração com NestJS

### 1. `PrismaService` (`apps/api/src/prisma/prisma.service.ts`)

Estende o `PrismaClient` e inicializa a conexão no ciclo de vida do módulo:

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }
}

```

### 2. `PrismaModule` (`apps/api/src/prisma/prisma.module.ts`)

Encapsula o serviço para ser importado por outros módulos de domínio:

```typescript
import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}

```

### 3. Exemplo de Consulta (`apps/api/src/users/users.service.ts`)

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany();
  }
}

```

---

## 8. Guia Passo a Passo de Configuração do Ambiente

Execute estes passos na primeira vez em que clonar o repositório em uma nova máquina:

1. **Instalar dependências do workspace:**
```bash
pnpm install

```


2. **Configurar os arquivos de ambiente `.env`:**
* Crie o `.env` na raiz informando a `POSTGRES_PASSWORD`.
* Crie o `apps/api/.env` com a string `DATABASE_URL` correspondente.


3. **Subir o banco de dados:**
```bash
docker compose up -d

```


4. **Sincronizar a estrutura do banco e gerar o client:**
```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma generate

```


5. **Iniciar a aplicação:**
```bash
# Terminal 1: Backend
pnpm dev:api

# Terminal 2: Frontend
pnpm dev:web

```



---

## 9. Testes e Validação de Funcionamento

Com os serviços ativos, valide o fluxo de dados:

| Escopo | Execução / Rota | Retorno Esperado |
| --- | --- | --- |
| **Status do Banco** | `docker compose ps` | Status `commonroom-db (healthy)` |
| **Healthcheck API** | `GET http://localhost:3000/api/health` | `{"status":"ok","service":"commonroom-api"}` |
| **Leitura da Tabela** | `GET http://localhost:3000/api/users` | Array de usuários `[]` |

### Inserção de Dados para Teste Local

Caso queira povoar a tabela de teste no seu ambiente local via `psql`:

```bash
docker compose exec db psql -U commonroom -d commonroom -c "INSERT INTO \"User\" (\"id\", \"username\", \"createdAt\") VALUES (gen_random_uuid()::text, 'usuario_teste', NOW());"

```

Uma nova requisição para `GET /api/users` deverá retornar o objeto contendo o registro recém-criado.

---

## 10. Resolução de Problemas (Troubleshooting)

### Permissão Negada no Docker (`permission denied ... docker.sock`)

Adicione o seu usuário Linux ao grupo de permissões do Docker:

```bash
sudo usermod -aG docker $USER
newgrp docker

```

### Falha de Autenticação no Prisma (`P1000`)

* Verifique se a senha informada em `apps/api/.env` no parâmetro `DATABASE_URL` é idêntica à senha do arquivo `.env` da raiz.
* Note que alterar a variável `POSTGRES_PASSWORD` no `.env` após a criação do volume **não** altera a senha do banco já criado.

### Conexão Recusada na Porta 5432

1. Confirme se o container está saudável com `docker compose ps`.
2. Garanta que nenhum serviço PostgreSQL local (fora do Docker) esteja ocupando a porta `5432` da máquina.

```
