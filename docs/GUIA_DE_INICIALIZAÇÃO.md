# CommonRoom

## 1. Visão geral da arquitetura

```text
Navegador
    |
    | http://localhost:8080
    v
Nginx (serviço web, porta interna 80)
    |  ├── /        -> arquivos compilados do React
    |  └── /api/*   -> proxy reverso
    v
NestJS (serviço api, porta interna 3000)
    |
    | Prisma
    v
PostgreSQL (serviço db, porta interna 5432)
```

O Nginx serve o frontend compilado e encaminha requisições `/api` para o NestJS. A API e o banco se comunicam pela rede interna do Docker Compose. A porta da API **não é publicada no computador** no ambiente integrado; o acesso HTTP à aplicação acontece pela porta `8080`.

### Estrutura principal

```text
.
├── apps/
│   ├── api/                  # NestJS, Prisma e migrations
│   │   ├── Dockerfile
│   │   ├── prisma/
│   │   ├── prisma.config.ts
│   │   └── .env.example
│   └── web/                  # React, Vite e Nginx
│       ├── Dockerfile
│       └── nginx.conf
├── compose.yaml
├── .env.example
├── package.json
├── pnpm-lock.yaml
└── pnpm-workspace.yaml
```

---

## 2. Pré-requisitos

### Para executar com Docker (recomendado)

- Git.
- Docker Engine ou Docker Desktop com o plugin **Docker Compose v2** (`docker compose`).
- Docker em execução e permissão para usar o comando `docker`.
- Portas locais **8080** e **5432** disponíveis.

Verifique a instalação:

```bash
git --version
docker --version
docker compose version
docker info
```

> **Windows + WSL2:** execute os comandos no terminal Linux do WSL com a integração do Docker habilitada. Se usar Docker Desktop, confira a integração com sua distribuição WSL.

### Para desenvolvimento fora dos containers

Além do Docker para o PostgreSQL, instale **Node.js 24** e **pnpm 10.34.7** (o repositório declara essa versão em `packageManager`). O Corepack pode gerenciar o pnpm:

```bash
node --version
corepack enable
pnpm --version
```

---

## 3. Instalação e primeira execução com Docker Compose

### Passo 1 — Clonar o repositório

```bash
git clone https://github.com/raqueljacques/CommonRoom.git
cd CommonRoom
```

> Se você já tem o repositório clonado, apenas entre na pasta raiz — a que contém `compose.yaml`.

### Passo 2 — Criar o arquivo de ambiente da raiz

```bash
cp .env.example .env
```

Abra o arquivo `.env` e defina uma senha **local e privada**:

```dotenv
POSTGRES_PASSWORD=coloque_uma_senha_local_forte_aqui
```

- **Não versione `.env`**: ele é ignorado pelo Git.
- O `.env.example` é somente um modelo e pode ser versionado.
- Para esta configuração, prefira uma senha sem caracteres que precisem de codificação em URLs (como `@`, `#`, `/`, `?` e `%`), pois o Compose insere a senha diretamente na `DATABASE_URL`. Antes de usar senhas com esses caracteres, ajuste a forma de construir a URL.
- O Compose utiliza a mesma senha para inicializar o PostgreSQL e conectar o Prisma.

**Não é necessário criar `apps/api/.env` para rodar tudo pelo Docker Compose.** A API recebe `DATABASE_URL` diretamente do `compose.yaml`.

### Passo 3 — Construir e iniciar os serviços

Na raiz do repositório:

```bash
docker compose up -d --build
```

O Compose inicia:

1. **`db`**: PostgreSQL 17 com armazenamento persistente.
2. **`api`**: NestJS; aguarda o banco ficar saudável, aplica migrations pendentes com `prisma migrate deploy` e inicia a API.
3. **`web`**: Nginx que serve o React compilado e encaminha `/api` para a API.

Na primeira execução, o download das imagens e a compilação podem levar alguns minutos.

### Passo 4 — Verificar os containers

```bash
docker compose ps
```

Os serviços `commonroom-db`, `commonroom-api` e `commonroom-web` devem aparecer em execução; o banco deve ficar `healthy`.

Para acompanhar os logs:

```bash
docker compose logs -f
```

Pressione `Ctrl+C` para sair da visualização dos logs; isso **não desliga os containers**.

### Passo 5 — Acessar e testar

Abra no navegador:

**http://localhost:8080**

Teste a API através do Nginx:

```bash
curl http://localhost:8080/api/health
```

Resposta esperada:

```json
{ "status": "ok", "service": "commonroom-api" }
```

Outro endpoint disponível:

```bash
curl http://localhost:8080/api/users
```

> A API não está publicada diretamente em `localhost:3001`. Esse comportamento é intencional: no Compose, o Nginx é o ponto de entrada HTTP.

---

## 4. Conexão com o Banco de Dados (DBeaver / Clientes SQL)

Para se conectar diretamente ao banco PostgreSQL através de ferramentas de gerenciamento de banco de dados como **DBeaver**, **TablePlus** ou **Postico**:

### Dados de Conexão

| Campo               | Valor                                                             |
| :------------------ | :---------------------------------------------------------------- |
| **Driver / Tipo**   | PostgreSQL                                                        |
| **Host / Hostname** | `localhost` (ou `127.0.0.1`)                                      |
| **Porta**           | `5432`                                                            |
| **Database Name**   | `commonroom`                                                      |
| **Username**        | `commonroom`                                                      |
| **Password**        | A senha configurada na variável `POSTGRES_PASSWORD` do seu `.env` |

### Alterando a Porta do Banco (se a porta 5432 estiver ocupada)

Caso o seu computador já possua outra instância do PostgreSQL ou serviço utilizando a porta `5432`, você pode alterar a porta exposta localmente editando a seção `ports` do serviço `db` no arquivo `compose.yaml`:

```yaml
services:
  db:
    # ...
    ports:
      - '127.0.0.1:5433:5432' # Altera a porta exposta no host de 5432 para 5433
```

> **Nota:** Ao alterar para `5433` (ou outra porta), lembre-se de usar a nova porta ao conectar no DBeaver (`Porta: 5433`) e de atualizar a `DATABASE_URL` no arquivo `apps/api/.env` se for rodar o backend fora do Docker.

---

## 5. Comandos úteis do Docker Compose

Execute os comandos na raiz do projeto:

| Objetivo                        | Comando                              |
| :------------------------------ | :----------------------------------- |
| Iniciar os serviços             | `docker compose up -d`               |
| Reconstruir imagens e iniciar   | `docker compose up -d --build`       |
| Ver estado dos serviços         | `docker compose ps`                  |
| Acompanhar logs                 | `docker compose logs -f`             |
| Ver logs da API                 | `docker compose logs --tail=100 api` |
| Ver logs do frontend            | `docker compose logs --tail=100 web` |
| Ver logs do PostgreSQL          | `docker compose logs --tail=100 db`  |
| Validar a configuração          | `docker compose config --quiet`      |
| Parar os serviços               | `docker compose stop`                |
| Iniciar serviços parados        | `docker compose start`               |
| Parar e remover containers/rede | `docker compose down`                |

**Atenção:** **não use `docker compose down -v`** como comando rotineiro. A opção `-v` remove volumes gerenciados pelo Compose e pode **apagar permanentemente os dados do PostgreSQL**. O volume do projeto chama-se `commonroom_postgres_data`.

---

## 6. Banco de dados e migrations do Prisma

O PostgreSQL é executado no serviço `db` e seus dados persistem no volume Docker `commonroom_postgres_data`.

A API utiliza o Prisma. Ao iniciar o container, o Dockerfile executa:

```bash
pnpm exec prisma migrate deploy && exec node dist/main.js
```

Assim, o Prisma aplica as migrations existentes **antes** de iniciar o NestJS. Se a aplicação já estiver atualizada, nenhuma migration nova será aplicada. **Não é necessário executar migrations manualmente na primeira inicialização via Compose.**

Para consultar as tabelas do banco via terminal:

```bash
docker compose exec db psql -U commonroom -d commonroom -c '\dt'
```

> **Importante:** o valor de `POSTGRES_PASSWORD` é usado pelo PostgreSQL na **primeira inicialização** do volume. Alterar a variável posteriormente não troca automaticamente a senha de um banco já existente. Não remova o volume para “corrigir” uma senha sem antes avaliar os dados armazenados.

---

## 7. Desenvolvimento local com pnpm

O Docker Compose é a forma mais simples de executar a aplicação integrada. Para desenvolver com atualização automática do código, você também pode executar React e NestJS diretamente no computador.

### Passo 1 — Instalar dependências

Na raiz do monorepo:

```bash
corepack enable
pnpm install --frozen-lockfile
```

### Passo 2 — Iniciar somente o PostgreSQL no Docker

```bash
docker compose up -d db
```

O banco fica acessível em `localhost:5432` no computador.

### Passo 3 — Configurar a API local

```bash
cp apps/api/.env.example apps/api/.env
```

Edite `apps/api/.env` para que a senha em `DATABASE_URL` seja **igual à senha real** do `.env` da raiz:

```dotenv
DATABASE_URL="postgresql://commonroom:SUA_SENHA_LOCAL@localhost:5432/commonroom"
```

Observe a diferença de endereços:

- **API executada no computador:** `localhost:5432`.
- **API executada dentro do Compose:** `db:5432`.

O arquivo `apps/api/.env` também não deve ser versionado.

### Passo 4 — Gerar o Prisma Client

```bash
pnpm --filter api exec prisma generate
```

Se o banco estiver novo e você estiver preparando o ambiente de desenvolvimento local, aplique as migrations versionadas:

```bash
pnpm --filter api exec prisma migrate deploy
```

### Passo 5 — Iniciar backend e frontend

Abra **dois terminais**, ambos na raiz do repositório:

**Terminal 1 — API NestJS:**

```bash
pnpm dev:api
```

**Terminal 2 — Frontend Vite:**

```bash
pnpm dev:web
```

A API local utiliza a porta **3000**. O Vite informa no terminal o endereço do frontend (geralmente `http://localhost:5173`). Durante o desenvolvimento, o proxy do Vite encaminha `/api` para a API local.

> **Evite iniciar simultaneamente os serviços Docker `web`/`api` e as versões locais sem necessidade**, para não confundir os endereços e os testes. O banco Docker pode permanecer ativo para atender ao backend local.

### Scripts do monorepo

| Comando        | O que faz                                      |
| :------------- | :--------------------------------------------- |
| `pnpm dev:api` | Inicia NestJS em modo de desenvolvimento       |
| `pnpm dev:web` | Inicia Vite em modo de desenvolvimento         |
| `pnpm build`   | Compila os pacotes que possuem script de build |
| `pnpm test`    | Executa os testes disponíveis                  |
| `pnpm lint`    | Executa os linters disponíveis                 |

---

## 8. Solução de problemas

### `docker compose` reclama de `POSTGRES_PASSWORD`

Confira se você criou o `.env` **na raiz do projeto** e definiu um valor não vazio:

```bash
ls -la .env
```

Evite compartilhar a saída completa de `docker compose config`, pois ela pode revelar senhas interpoladas.

### Porta 8080 ou 5432 já está em uso

Verifique se outro processo ou container ocupa a porta. Se for a porta `5432`, você pode alterar o mapeamento no `compose.yaml` (ex: `'127.0.0.1:5433:5432'`) ou parar o serviço local que está utilizando a porta.

### API não inicia

```bash
docker compose logs --tail=100 api
```

Confira se o banco está saudável (`docker compose ps`) e procure mensagens de falha na conexão ou nas migrations.

### Frontend abre, mas `/api/health` falha

```bash
docker compose logs --tail=100 web
docker compose logs --tail=100 api
curl -i http://localhost:8080/api/health
```

O Nginx encaminha `/api` para `http://api:3000` dentro da rede Docker. Um erro `502` pode indicar que a API não está disponível.

### `localhost:3001` não responde

Isso é **esperado** na configuração atual. A porta da API não é publicada no computador. Utilize `http://localhost:8080/api/...` pelo Nginx ou execute a API localmente com `pnpm dev:api`.

### Mudei a senha no `.env` e a conexão falhou

A senha do PostgreSQL persistente não muda automaticamente quando você altera o `.env`. Preserve os dados e ajuste as credenciais de forma consistente antes de reiniciar a aplicação. Não remova o volume como primeira tentativa.

---
