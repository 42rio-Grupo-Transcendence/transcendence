# CommonRoom — Guia de infraestrutura local: Docker Compose, PostgreSQL e Prisma

> **Objetivo:** ajudar os integrantes da equipe a preparar, executar, entender e diagnosticar a camada de banco de dados do CommonRoom no ambiente de desenvolvimento.
>
> **Escopo:** configuração local já implementada e testada. Não é um guia de produção nem define o modelo definitivo de usuários ou autenticação.

## 1. Visão geral

O CommonRoom utiliza um monorepositório com **pnpm**, uma API em **NestJS**, uma interface em **React + Vite** e um banco **PostgreSQL 17** executado em um container via **Docker Compose**. O **Prisma ORM 6** é usado na API para descrever modelos, versionar alterações no banco (migrations) e executar consultas tipadas.

```text
Navegador / React + Vite (localhost:5173)
           │ requisições /api (proxy de desenvolvimento)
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

**Responsabilidades:**

- **Docker Compose:** inicia e configura o serviço de banco no desenvolvimento local.
- **PostgreSQL:** armazena os registros de maneira persistente.
- **Prisma Schema:** declara os modelos de dados da aplicação.
- **Prisma Migrate:** cria e aplica alterações estruturais no banco, registradas em arquivos SQL versionáveis.
- **Prisma Client:** oferece métodos de consulta a partir dos modelos.
- **NestJS:** expõe endpoints HTTP e organiza a lógica em módulos, controllers e services.

## 2. Pré-requisitos

- Git e acesso ao repositório CommonRoom.
- Node.js e pnpm instalados; a configuração inicial foi validada com **Node 24.22.0** e **pnpm 10.34.7**. Verifique a versão esperada no `package.json` da raiz.
- Docker Engine com Docker Compose. No Windows, o ambiente de referência é **WSL2 (Ubuntu) + Docker Desktop com integração WSL habilitada**.
- Porta **5432** disponível no host para PostgreSQL, **3000** para a API e **5173** para o Vite (quando usados).

Verificações úteis:

```bash
node --version
pnpm --version
docker --version
docker compose version
docker ps
```

Se `docker ps` falhar por falta de permissão, consulte a seção **10. Problemas comuns**.

## 3. Estrutura dos arquivos relevantes

```text
commonroom/                        # nome ilustrativo da pasta do repositório
├── compose.yaml
├── .env                           # segredo local; NÃO versionar
├── .env.example                   # modelo sem segredos; versionar
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── apps/
│   ├── api/
│   │   ├── .env                   # DATABASE_URL local; NÃO versionar
│   │   ├── prisma.config.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   └── src/
│   │       ├── prisma/
│   │       │   ├── prisma.module.ts
│   │       │   └── prisma.service.ts
│   │       ├── users/
│   │       │   ├── users.module.ts
│   │       │   ├── users.controller.ts
│   │       │   └── users.service.ts
│   │       ├── app.module.ts
│   │       └── app.controller.ts
│   └── web/
└── docs/
    └── infraestrutura-docker-postgres-prisma.md
```

## 4. Docker Compose e PostgreSQL

O arquivo `compose.yaml`, na raiz, define o serviço `db`:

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

### O que cada parte faz?

| Configuração              | Função                                                             |
| ------------------------- | ------------------------------------------------------------------ |
| `postgres:17`             | Usa a imagem oficial do PostgreSQL, série 17.                      |
| `container_name`          | Nome previsível do container para diagnóstico.                     |
| `restart: unless-stopped` | Reinicia o serviço em condições usuais, salvo parada intencional.  |
| `POSTGRES_USER`           | Usuário criado na inicialização de um banco novo.                  |
| `POSTGRES_PASSWORD`       | Senha inicial, recebida do `.env` da raiz.                         |
| `POSTGRES_DB`             | Banco criado na inicialização.                                     |
| `127.0.0.1:5432:5432`     | Expõe a porta apenas no loopback do host.                          |
| `postgres_data`           | Persiste os arquivos do banco entre reinicializações do container. |
| `healthcheck`             | Verifica se o PostgreSQL está aceitando conexões.                  |

**Importante:** o volume `postgres_data` é gerenciado pelo Docker; ele **não** é um diretório do Git. Parar/remover o container normalmente não apaga os dados se o volume for preservado.

### Comandos de operação

Na **raiz do repositório**:

```bash
docker compose up -d          # inicia o banco em segundo plano
docker compose ps             # mostra o estado do serviço
docker compose logs -f db     # acompanha logs do banco
docker compose stop           # para o serviço, preservando dados
docker compose down           # remove containers/rede, preservando o volume nomeado
```

**Não use `docker compose down -v` por rotina.** A opção `-v` remove os volumes declarados pelo Compose e pode destruir os dados locais do PostgreSQL.

### Acessar o banco pelo psql

```bash
docker compose exec db psql -U commonroom -d commonroom
```

Dentro do `psql`:

```sql
\dt
SELECT current_user, current_database();
SELECT * FROM "User";
\q
```

A tabela `"User"` exige aspas para preservar as letras maiúsculas do identificador criado pelo Prisma.

## 5. Variáveis de ambiente e segurança

Existem **dois arquivos `.env` com finalidades diferentes**:

| Arquivo         | Quem utiliza                                  | Variável            |
| --------------- | --------------------------------------------- | ------------------- |
| `.env` (raiz)   | Docker Compose                                | `POSTGRES_PASSWORD` |
| `apps/api/.env` | Prisma CLI e NestJS, na execução local da API | `DATABASE_URL`      |

Exemplo **fictício**, sem credenciais reais:

**Raiz — `.env`:**

```dotenv
POSTGRES_PASSWORD=troque_por_uma_senha_local_forte
```

**API — `apps/api/.env`:**

```dotenv
DATABASE_URL="postgresql://commonroom:troque_por_uma_senha_local_forte@localhost:5432/commonroom?schema=public"
```

A senha da URL precisa corresponder à senha efetiva do usuário no PostgreSQL. Caracteres especiais da senha na URL (por exemplo `@`, `#`, `/`, `%`) devem ser codificados conforme as regras de URL; `@` torna-se `%40`.

**Regras de segurança:**

1. Nunca versionar `.env` com segredos; confirmar as regras do `.gitignore`.
2. Versionar arquivos `.env.example` apenas com valores fictícios/placeholders.
3. Não enviar credenciais em issues, prints, commits ou mensagens de equipe.
4. Alterar `POSTGRES_PASSWORD` no `.env` **não altera automaticamente** a senha de um usuário já criado no volume persistente. Para redefini-la, use o `psql` e `\password commonroom`, depois atualize os arquivos locais.

> A execução da API via scripts `pnpm --filter api ...` usa o diretório de trabalho do pacote `apps/api`, permitindo carregar o `.env` desse pacote. Se iniciar o NestJS de outra forma, confirme o diretório de trabalho e a carga das variáveis.

## 6. Prisma ORM: schema, migrations e client

O projeto utiliza **Prisma 6.19.3** (`prisma` como dependência de desenvolvimento e `@prisma/client` como dependência da API).

### Modelo inicial de teste

Em `apps/api/prisma/schema.prisma`:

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

Esse é um **modelo mínimo para validar a integração**, não uma decisão final sobre campos de cadastro, autenticação ou perfis do CommonRoom.

O arquivo `apps/api/prisma.config.ts` indica o caminho do schema e das migrations e lê a URL de conexão do ambiente. Uma configuração compatível com o setup utilizado é:

```typescript
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```

### Comandos Prisma — executar em `apps/api`

```bash
cd apps/api
pnpm exec prisma validate                  # valida o schema
pnpm exec prisma migrate status            # confere histórico e pendências
pnpm exec prisma migrate dev --name nome   # cria/aplica migration em desenvolvimento
pnpm exec prisma migrate deploy            # aplica migrations existentes, sem criar novas
pnpm exec prisma generate                  # gera/atualiza Prisma Client
```

**Diferenças importantes:**

- `migrate dev`: usado por quem **altera o schema** durante o desenvolvimento; cria arquivos de migration e aplica mudanças no banco local.
- `migrate deploy`: usado para **aplicar migrations já versionadas**, como no setup de outro integrante.
- `generate`: atualiza o Prisma Client com base no schema. Execute quando necessário, especialmente após mudanças de schema ou se o client não tiver sido gerado na instalação.
- `db pull`: lê um **banco existente** para gerar modelos a partir de suas tabelas. **Não** cria tabelas. Não é necessário no fluxo habitual deste projeto.

A migration inicial já foi aplicada e `prisma migrate status` retornou **`1 migration found`** e **`Database schema is up to date!`** no ambiente de referência.

Os arquivos em `apps/api/prisma/migrations/` devem ser commitados. **Os dados inseridos no banco não entram no Git**.

## 7. Integração do Prisma com NestJS

### PrismaService

Em `apps/api/src/prisma/prisma.service.ts`:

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

O `PrismaService` herda as operações do Prisma Client e estabelece conexão na inicialização do módulo. No ambiente local, a API precisa receber `DATABASE_URL` via arquivo `.env` carregado pelo `@nestjs/config`.

### PrismaModule

Em `apps/api/src/prisma/prisma.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

`providers` registra o serviço e `exports` o disponibiliza aos módulos que importarem `PrismaModule`. **Não é necessário marcar o módulo como global.**

### UsersModule e fluxo da consulta

Em `apps/api/src/users/users.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
```

O `UsersController` recebe `GET /users` (com prefixo global `/api`) e chama `UsersService.findAll()`. O service consulta:

```typescript
return this.prisma.user.findMany();
```

O `AppModule` importa `UsersModule` e `ConfigModule.forRoot({ isGlobal: true })`. O endpoint `/api/health` permanece no `AppController`.

## 8. Configuração inicial para outro integrante

> Execute os comandos na **raiz do repositório**, salvo indicação contrária. Pressupõe que o código e as migrations já foram enviados ao Git.

**1. Clonar o repositório e instalar dependências**

```bash
git clone https://github.com/raqueljacques/CommonRoom.git
cd CommonRoom
pnpm install
```

**2. Criar os arquivos de ambiente**

- Criar `.env` na raiz, com `POSTGRES_PASSWORD`.
- Criar `apps/api/.env`, com `DATABASE_URL` apontando para `localhost:5432`, banco e usuário `commonroom`, usando a mesma senha.
- Utilizar `.env.example` como referência quando disponível; não commitar os arquivos com segredos.

**3. Iniciar e verificar o banco**

```bash
docker compose up -d
docker compose ps
```

Aguarde até o serviço aparecer como `healthy`.

**4. Aplicar as migrations existentes**

```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma generate
```

**5. Iniciar a API**

```bash
pnpm dev:api
```

Para iniciar a interface, em **outro terminal**, na raiz:

```bash
pnpm dev:web
```

> Não execute `prisma init`, `prisma db pull` nem `migrate dev --name init` para configurar uma cópia do projeto que já contém as migrations iniciais.

## 9. Verificação do funcionamento

Com o Docker e a API em execução:

| Verificação          | Como testar                                    | Resultado esperado                           |
| -------------------- | ---------------------------------------------- | -------------------------------------------- |
| Banco ativo          | `docker compose ps`                            | `commonroom-db` saudável (`healthy`)         |
| Migrations           | `pnpm --filter api exec prisma migrate status` | Schema atualizado                            |
| Saúde da API         | `http://localhost:3000/api/health`             | `{"status":"ok","service":"commonroom-api"}` |
| Consulta de usuários | `http://localhost:3000/api/users`              | Array JSON; `[]` se não houver registros     |

No ambiente de referência, foi inserido manualmente um usuário chamado `usuario_teste` e a rota `/api/users` retornou esse registro. **Esse usuário é dado local de teste, não faz parte do repositório nem será criado automaticamente em outras máquinas.**

### Inserção manual opcional para testar a leitura

Somente se quiser testar um banco local sem usuários:

```bash
docker compose exec db psql -U commonroom -d commonroom
```

```sql
INSERT INTO "User" ("id", "username", "createdAt")
VALUES (gen_random_uuid()::text, 'usuario_teste', NOW());
```

A consulta a `GET /api/users` deverá mostrar o registro. Como `username` é único, repetir o `INSERT` com o mesmo valor resultará em erro de duplicidade.

## 10. Problemas comuns

### `permission denied ... /var/run/docker.sock`

O usuário da sessão Linux não tem acesso ao socket do Docker. Confira:

```bash
groups
```

Se o usuário já pertencer ao grupo `docker`, mas a sessão ainda não reconhecer essa associação:

```bash
newgrp docker
docker ps
```

Se ainda não pertencer ao grupo, pode ser necessário:

```bash
sudo usermod -aG docker "$USER"
```

Em seguida, **encerre e reabra a sessão Linux/WSL** para aplicar a alteração (ou use `newgrp docker` para a sessão atual). No Windows, `wsl --shutdown` reinicia as distribuições WSL e encerra os processos em execução nelas; use com cuidado. A associação ao grupo `docker` concede privilégios elevados no host.

### Prisma `P1000`: autenticação recusada

A URL chegou ao PostgreSQL, mas as credenciais não foram aceitas. Verifique a senha efetiva do banco, `apps/api/.env` e a codificação de caracteres especiais na `DATABASE_URL`. Uma mudança posterior de `POSTGRES_PASSWORD` não redefine a senha persistida no banco.

### Prisma `P4001`: banco vazio ao executar `db pull`

É esperado quando o PostgreSQL não tem tabelas. `db pull` serve para introspecção, **não** para criar tabelas. Em um banco novo, aplique as migrations existentes com `migrate deploy`.

### `Already in sync, no schema change or pending migration was found`

Não é um erro: o Prisma não detectou alterações estruturais pendentes. Confira com `prisma migrate status`.

### API não consegue conectar ao banco

Confira, nesta ordem:

1. `docker compose ps`: o container está ativo e saudável?
2. `apps/api/.env`: `DATABASE_URL` está definida corretamente?
3. O backend foi iniciado no contexto de `apps/api` (por exemplo, `pnpm dev:api` na raiz)?
4. A porta `5432` está livre e publicada em `127.0.0.1`?
5. `docker compose logs db`: existem mensagens de erro?

### Porta `5432` ocupada

Outro PostgreSQL ou container pode estar usando a porta. Identifique o processo/serviço antes de modificar a configuração. Se alterar a porta publicada no Compose, ajuste também a porta da `DATABASE_URL`.

### Usuário de teste não aparece após clone ou em outro computador

É esperado: registros estão no volume Docker local, não no Git. As migrations reproduzem a **estrutura** do banco, não seus dados de teste.

## 11. Rotina diária de desenvolvimento

Na raiz do projeto:

```bash
docker compose up -d    # garante que o banco esteja iniciado
pnpm dev:api            # inicia a API
```

Se precisar da interface, em outro terminal:

```bash
pnpm dev:web
```

Ao alterar o `schema.prisma`, um integrante responsável pela mudança deve criar uma migration de desenvolvimento:

```bash
cd apps/api
pnpm exec prisma migrate dev --name descricao_da_alteracao
```

Revise e versione a migration junto da alteração do schema. Outros integrantes atualizam suas bases locais aplicando as migrations recebidas.
