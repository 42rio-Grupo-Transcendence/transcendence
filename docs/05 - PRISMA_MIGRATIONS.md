# CommonRoom — Migrations do Prisma na Inicialização do Docker

**Projeto:** CommonRoom  
**Local sugerido no repositório:** `docs/infraestrutura/prisma-migrations-docker.md`  

> 🎯 **Objetivo:** Registrar a estratégia de execução automática de migrations do PostgreSQL no momento da inicialização do container da API NestJS, detalhando os conceitos, os arquivos envolvidos e o procedimento de validação isolada em um ambiente limpo.

---

## 1. Contexto e Problema Resolvido

A arquitetura do **CommonRoom** é composta por:

* **NestJS** na API (`apps/api`)
* **Prisma 6.19.3** (ORM e gerenciamento de banco de dados)
* **PostgreSQL 17** (Persistência relacional)
* **Docker Compose** (Orquestração dos serviços `web`, `api` e `db`)

### ⚠️ O Problema Anterior
Nas versões iniciais da infraestrutura, a API NestJS inicializava diretamente via `node dist/main.js`. Em uma primeira execução ou em um novo ambiente de dev/CI, o container do PostgreSQL subia zerado e saudável, porém **sem as tabelas e esquemas necessários**. Como resultado, a API tentava responder requisições e falhava ao tentar realizar queries em um banco sem estrutura.

### ✅ A Solução Implementada
Acoplamos a execução das migrations pendentes do Prisma ao processo de startup do container da API. O schema é atualizado **antes** da aplicação NestJS começar a escutar requisições.

---

## 2. Conceito de Migrations e Comandos do Prisma

Uma *migration* é um script SQL versionado que define evoluções incrementais na estrutura do banco de dados (tabelas, colunas, chaves estrangeiras, índices). 

O Prisma gerencia essas alterações e rastreia quais já foram aplicadas no banco através da tabela interna `_prisma_migrations`.

```text
apps/api/prisma/migrations/
├── 20261015005604_init/
│   └── migration.sql
└── migration_lock.toml
```

### Diferença entre Comandos Prisma

| Comando | Ambiente Indicado | Comportamento |
| :--- | :--- | :--- |
| `prisma migrate dev` | **Desenvolvimento Local** | Compara o `schema.prisma` com o banco local, cria um novo arquivo SQL de migration e o aplica. |
| `prisma migrate deploy` | **Produção / Staging / CI** | Aplica as migrations **já existentes** que ainda não foram registradas na tabela `_prisma_migrations`. Não altera nem cria arquivos SQL. |
| `prisma generate` | **Build da Imagem / Install** | Gera os tipos e métodos do Prisma Client baseado no `schema.prisma`. |

> 📌 **Nota:** O `prisma migrate deploy` **não** executa o `prisma generate`. No CommonRoom, o Prisma Client é gerado durante o *build* da imagem Docker da API.

---

## 3. Fluxo de Inicialização dos Serviços

```text
               ┌──────────────────────────────────────────────────┐
               │                  Docker Compose                  │
               └────────────────────────┬─────────────────────────┘
                                        │
                                        ▼
                      ┌────────────────────────────────────┐
                      │ PostgreSQL (db) Inicia e Passa no  │
                      │            Healthcheck             │
                      └─────────────────┬──────────────────┘
                                        │
                                        ▼
                      ┌────────────────────────────────────┐
                      │      API (NestJS) Container        │
                      │              Inicia                │
                      └─────────────────┬──────────────────┘
                                        │
                                        ▼
                      ┌────────────────────────────────────┐
                      │    pnpm exec prisma migrate deploy │
                      └───────┬────────────────────┬───────┘
                              │                    │
                     Sucesso  │                    │  Falha
                              ▼                    ▼
                ┌───────────────────┐    ┌───────────────────┐
                │ Executa NestJS    │    │ Interrompe Startup│
                │ (node dist/main)  │    │  (Container cai)  │
                └───────────────────┘    └───────────────────┘
```

Dessa maneira:
1. Impede-se que a API atenda requisições com o banco em estado inconsistente.
2. Migrations já aplicadas são ignoradas de forma segura e idempotente pelo Prisma.

---

## 4. Configuração dos Arquivos do Projeto

### 4.1 Configuração do Prisma (`apps/api/prisma.config.ts`)

```typescript
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
```

### 4.2 Alinhamento no `Dockerfile` da API (`apps/api/Dockerfile`)

A instrução de inicialização foi ajustada para encadear a migration e a inicialização da aplicação:

```dockerfile
# Comando de inicialização anterior:
# CMD ["node", "dist/main.js"]

# Novo comando com auto-migration:
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node dist/main.js"]
```

#### Anatomia do comando:
* `sh -c`: Invoca o interpretador de comandos para permitir encadeamento.
* `pnpm exec prisma migrate deploy`: Aplica todas as migrations pendentes no banco configurado na `DATABASE_URL`.
* `&&`: Operador condicional lógico; o processo só prossegue se a migration retornar código de saída `0` (sucesso).
* `exec node dist/main.js`: Substitui o processo do shell pelo processo Node.js principal, garantindo o repasse correto de sinais POSIX (como `SIGTERM` e `SIGINT`).

### 4.3 Orquestração no Compose (`compose.yaml`)

```yaml
services:
  db:
    image: postgres:17
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 5

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    depends_on:
      db:
        condition: service_healthy
```

---

## 5. Guia de Validação em Banco Isolado (Sem Apagar os Dados Locais)

Para provar a robustez da solução sem afetar o volume persistente do ambiente local (`commonroom_postgres_data`), executamos um teste com uma instância limpa do PostgreSQL.

### Passo 1: Subir uma instância temporária do PostgreSQL

```bash
docker run -d \
  --name commonroom-db-test \
  --network commonroom_default \
  -e POSTGRES_USER=commonroom \
  -e POSTGRES_PASSWORD=teste_local_123 \
  -e POSTGRES_DB=commonroom \
  postgres:17
```

Aguarde o banco estar pronto para conexões:

```bash
docker exec commonroom-db-test pg_isready -U commonroom -d commonroom
```

### Passo 2: Executar a imagem da API apontando para o banco de teste

```bash
docker run --rm \
  --name commonroom-api-test \
  --network commonroom_default \
  -e DATABASE_URL="postgresql://commonroom:teste_local_123@commonroom-db-test:5432/commonroom" \
  commonroom-api:dev
```

### Passo 3: Log esperado de sucesso

```text
Datasource "db": PostgreSQL database "commonroom", schema "public" at "commonroom-db-test:5432"

1 migration found in prisma/migrations

Applying migration `20261015005604_init`

The following migration(s) have been applied:

migrations/
  └─ 20261015005604_init/
     └─ migration.sql

All migrations have been successfully applied.
[NestApplication] Nest application successfully started
```

### Passo 4: Inspeção das tabelas criadas no banco de teste

```bash
docker exec commonroom-db-test psql -U commonroom -d commonroom -c '\dt'
```

*Saída esperada:* Presença das tabelas do domínio do projeto (ex: `User`, `Room`) juntamente com a tabela de controle `_prisma_migrations`.

### Passo 5: Limpeza do ambiente de teste

```bash
docker rm -f -v commonroom-db-test
```

---

## 6. Diagnóstico e Resolução de Problemas

| Erro / Código | Causa Provável | Solução |
| :--- | :--- | :--- |
| **`P1000`** | Autenticação falhou em `DATABASE_URL` | Verifique usuário e senha no arquivo `.env`. Caracteres especiais na senha podem exigir *URL Encoding*. |
| **`P1001`** | Banco inacessível ou offline | Verifique se o container `db` passou no healthcheck e se está na mesma rede Docker. |
| **`Migration not found`** | A pasta `prisma/migrations` não foi copiada no Dockerfile | Confirme se a instrução `COPY apps/api/prisma ./prisma` está presente no estagio final do Dockerfile. |
| **API reiniciando em loop** | Falha em uma migration SQL | Inspecione com `docker compose logs api`. O operador `&&` evita a inicialização se o script SQL contiver um erro. |

---