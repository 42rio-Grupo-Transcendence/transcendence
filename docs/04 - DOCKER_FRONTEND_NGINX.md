# Dockerização do Frontend — React, Vite e Nginx

**Projeto:** CommonRoom  
**Local no repositório:** `docs/infraestrutura/docker-frontend-nginx.md`  
**Objetivo:** Registrar a arquitetura de containerização do frontend, explicando as decisões técnicas e padrões adotados para guiar a manutenção, facilitar _onboarding_ e servir de apoio para apresentações acadêmicas.

> ℹ️ **Nota de versão:** Este documento descreve a configuração implementada no CommonRoom durante a etapa de containerização do frontend. Caso a infraestrutura evolua, atualize este registro paralelamente às alterações do código.

---

## 1. Contexto e Objetivos Arquiteturais

O **CommonRoom** adota uma arquitetura em **monorepo** gerenciada com **pnpm**, composta por:

- **Frontend (`web`):** React 19, TypeScript, Vite 8;
- **Backend (`api`):** NestJS, Prisma ORM;
- **Banco de dados (`db`):** PostgreSQL.

```
                  ┌────────────────────────────────────────────────────────┐
                  │                 Rede Docker (compose)                  │
                  │                                                        │
┌───────────┐     │  ┌──────────────┐     /api/    ┌──────────────┐        │
│ Navegador │ ──8080──► Nginx (web) │ ────────────►│ NestJS (api) │        │
└───────────┘     │  └──────┬───────┘              └──────┬───────┘        │
                  │         │                             │                │
                  │   Servir estáticos               Prisma ORM            │
                  │   (dist/ React)                       │                │
                  │                                       ▼                │
                  │                                ┌──────────────┐        │
                  │                                │  PostgreSQL  │        │
                  │                                └──────────────┘        │
                  └────────────────────────────────────────────────────────┘
```

A containerização da camada web tem dois objetivos principais:

1. **Compilar a Single Page Application (SPA):** Gerar os ativos estáticos otimizados para produção via _multi-stage build_.
2. **Servir via HTTP + Proxy Reverso:** Entregar os ativos estáticos e encaminhar as chamadas `/api/...` diretamente para o container do backend sem expor a API a problemas de CORS em chamadas relativas.

---

## 2. Ambiente de Desenvolvimento vs. Execução em Produção

É fundamental distinguir os dois modos de execução da aplicação frontend:

### 2.1 Ambiente de Desenvolvimento (Vite Dev Server)

- **Comando:** `pnpm --filter web dev`
- **Comportamento:** Inicia o servidor HTTP de desenvolvimento do Vite (com _Hot Module Replacement_ / HMR).
- **Proxy de API:** O próprio Vite redireciona requisições locais para o backend através de sua opção `server.proxy`.

### 2.2 Build de Produção (Artefato Estático)

- **Script (`apps/web/package.json`):**
  ```json
  {
    "scripts": {
      "dev": "vite",
      "build": "tsc -b && vite build",
      "preview": "vite preview"
    }
  }
  ```
- **Fluxo de compilação (`pnpm --filter web build`):**
  1. `tsc -b`: Validação e checagem de tipos com o compilador TypeScript.
  2. `vite build`: Minificação, _tree-shaking_ e empacotamento em `apps/web/dist/`.
- **Resultado:** A pasta `dist/` contém apenas arquivos estáticos (`index.html`, JavaScript minificado, CSS, assets). **O processo de build não deixa nenhum servidor ativo.** Por isso, é necessário um servidor Web como o Nginx para servir esses arquivos ao cliente.

---

## 3. O Papel do Nginx

O **Nginx** é adotado na imagem final por ser leve, performático e confiável para atuar simultaneamente em duas frentes:

1. **Servidor Web Estático:** Disponibiliza os ativos estáticos gerados na etapa de build do Vite.
2. **Proxy Reverso:** Intercepta rotas iniciadas em `/api/` e as redireciona internamente para o serviço NestJS (`api:3000`).

> 💡 **Por que Nginx?** Embora soluções como Caddy ou Apache pudessem ser utilizadas, o Nginx oferece uma pegada de memória extremamente reduzida em sua versão Alpine, atende com alta performance de concorrência e simplifica a unificação de origens HTTP.

---

## 4. Multi-Stage Dockerfile

**Arquivo:** `apps/web/Dockerfile`

Utilizamos **Multi-Stage Build** para garantir que ferramentas pesadas como Node.js, pnpm e dependências de compilação não fiquem presentes na imagem final.

```dockerfile
# -----------------------------------------------------------------------------
# Estágio 1: Compilação da aplicação (Build)
# -----------------------------------------------------------------------------
FROM node:24-bookworm-slim AS build

WORKDIR /app
RUN corepack enable

# Copia os manifestos do workspace pnpm para otimização de cache de camadas
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile

# Copia os fontes do frontend e gera o build de produção
COPY apps/web ./apps/web
RUN pnpm --filter web build

# -----------------------------------------------------------------------------
# Estágio 2: Imagem final para execução (Runtime)
# -----------------------------------------------------------------------------
FROM nginx:alpine

# Configuração customizada do Nginx
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

# Transfere apenas o resultado compilado da etapa anterior
COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
```

### Análise dos Estágios:

- **Estágio 1 (`build`):**
  - Habilita o `corepack` para sincronizar a versão do `pnpm`.
  - Utiliza `pnpm install --frozen-lockfile` para garantir reprodutibilidade estrita.
  - Otimiza o cache do Docker copiando primeiro os arquivos de manifesto (`package.json`, `pnpm-lock.yaml`).
- **Estágio 2 (`runtime`):**
  - Baseado em `nginx:alpine` (tamanho inferior a 30 MB).
  - Descarta o ambiente Node.js, código-fonte e pasta `node_modules`.
  - `EXPOSE 80`: Informa a porta interna que o serviço escuta dentro da rede do container.

---

## 5. Configuração do Nginx (`nginx.conf`)

**Arquivo:** `apps/web/nginx.conf`

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # Encaminhamento de chamadas da API (Proxy Reverso)
    location /api/ {
        proxy_pass http://api:3000;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Tratamento de rotas de Client-Side Routing (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Principais Diretivas Explicadas:

- `try_files $uri $uri/ /index.html`: Garante o funcionamento de **Client-Side Routing** (ex: React Router). Caso o usuário acesse `/dashboard` diretamente pelo navegador, o Nginx redireciona a requisição para `index.html`, permitindo ao React controlar a rota.
- `proxy_pass http://api:3000;`: Repassa as requisições `/api/` para o container do backend.
  - **Atenção à sintaxe:** Ao omitir a barra no final (`http://api:3000`), a URI original é preservada. A rota `/api/users` chega exatamente como `/api/users` no NestJS.
- **Resolução DNS Docker:** O host `api` é resolvido automaticamente pelo DNS interno do Docker Compose para o IP do container da API.

---

## 6. Mapeamento de Portas e Redes no Compose

**Trecho do arquivo `compose.yaml`:**

```yaml
services:
  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
    image: commonroom-web:dev
    container_name: commonroom-web
    ports:
      - '127.0.0.1:8080:80'
    depends_on:
      - api
    restart: unless-stopped
```

### Visão Geral de Portas e Comunicação:

| Serviço | Mapeamento (`Host:Container`) | Descrição e Acesso                                                |
| :------ | :---------------------------- | :---------------------------------------------------------------- |
| `web`   | `127.0.0.1:8080:80`           | Interface React + Proxy Nginx (`http://localhost:8080`)           |
| `api`   | `127.0.0.1:3001:3000`         | Endpoints NestJS (`http://localhost:3001` - Acesso direto de dev) |
| `db`    | `127.0.0.1:5432:5432`         | Banco PostgreSQL (`localhost:5432`)                               |

> ⚠️ **`localhost` dentro do container:** No container `web`, `localhost` refere-se a ele próprio. A comunicação com o NestJS deve ser feita obrigatoriamente através do nome do serviço no Compose (`http://api:3000`).

---

## 7. Eliminação de Problemas com CORS via Same-Origin Policy

Quando o frontend em React efetua chamadas à API utilizando caminhos relativos:

```javascript
// A requisição vai automaticamente para http://localhost:8080/api/users
const response = await fetch('/api/users');
```

Como o navegador acessa o site via `http://localhost:8080` e a requisição vai para `http://localhost:8080/api/...`, para o navegador **ambos estão sob a mesma origem** (protocolo, domínio e porta idênticos).

Isso elimina restrições de CORS em requisições feitas a partir do navegador, dispensando permissões adicionais de origens cruzadas no NestJS para este fluxo.

---

## 8. Guia de Operação e Validação

Execute todos os comandos a partir da **raiz do repositório**.

### 8.1 Construir a imagem individualmente

```bash
docker build -f apps/web/Dockerfile -t commonroom-web:dev .
```

### 8.2 Validar a sintaxe do Docker Compose

```bash
docker compose config --quiet
```

### 8.3 Iniciar os containers em segundo plano

```bash
docker compose up -d --build
```

### 8.4 Validar o status dos serviços

```bash
docker compose ps
```

### 8.5 Testar endpoints e proxy via terminal

```bash
# 1. Validar disponibilidade do Nginx (Frontend)
curl -I http://localhost:8080

# 2. Validar rota de health-check via Proxy Reverso (Nginx -> NestJS)
curl http://localhost:8080/api/health

# 3. Comparar com acesso direto à API
curl http://localhost:3001/api/health
```

**Resposta esperada (`/api/health`):**

```json
{
  "status": "ok",
  "service": "commonroom-api"
}
```

---

## 9. Tabela de Diagnóstico e Resolução de Problemas

| Sintoma                                      | Causa Provável                                                | Solução / Comando                                                        |
| :------------------------------------------- | :------------------------------------------------------------ | :----------------------------------------------------------------------- |
| **Build falha na etapa `build`**             | Erro de tipagem TypeScript ou divergência em `pnpm-lock.yaml` | Rode `pnpm --filter web build` localmente para ver o log do compilador.  |
| **`http://localhost:8080` inacessível**      | Container `web` inativo ou porta 8080 em uso na máquina       | Execute `docker compose ps` e `docker compose logs web`.                 |
| **Erro `502 Bad Gateway` em `/api/*`**       | Nginx não consegue conectar no container `api:3000`           | Verifique se o container `api` está rodando (`docker compose logs api`). |
| **Erro `404 Not Found` em `/api/*`**         | Regra de `proxy_pass` ou prefixo global do NestJS incorreto   | Verifique se o NestJS configura `app.setGlobalPrefix('api')`.            |
| **404 ao dar F5 em rotas internas do React** | Configuração do `try_files` ausente no `nginx.conf`           | Confirme a presença de `try_files $uri $uri/ /index.html;`.              |
| **Alterações no `nginx.conf` não aplicam**   | Reuso do cache de imagem antiga do Nginx                      | Force a recompilação: `docker compose up -d --build web`.                |

---

## 10. Considerações de Arquitetura e Próximos Passos

### Vantagens da Abordagem Adotada

- **Isolamento de Responsabilidades:** Vite compila, Nginx entrega arquivos e NestJS processa regras de negócio.
- **Segurança e Tamanho Reduzido:** Imagem Nginx Alpine minificada e sem ferramentas de build Node.js expostas.
- **Acesso Simplificado:** Ponto único de entrada em ambiente local (`http://localhost:8080`).
