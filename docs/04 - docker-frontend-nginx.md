# Dockerização do frontend — React, Vite e Nginx

**Projeto:** CommonRoom  
**Local sugerido no repositório:** `docs/infraestrutura/docker-frontend-nginx.md`  
**Objetivo:** registrar a implementação e explicar as decisões técnicas para desenvolvimento, manutenção e apresentação acadêmica.

> Este documento descreve a configuração implementada no CommonRoom durante a etapa de containerização do frontend. Os exemplos refletem os arquivos construídos nesta etapa; caso a configuração evolua, atualize-os junto com o código.

## 1. Contexto e objetivo

O CommonRoom utiliza um monorepo com **pnpm**, frontend **React 19 + TypeScript + Vite 8**, backend **NestJS + Prisma** e banco **PostgreSQL**. O Docker Compose organiza três serviços:

- `web`: Nginx servindo o frontend compilado e encaminhando `/api` para o backend;
- `api`: NestJS, responsável pelos endpoints e regras de negócio;
- `db`: PostgreSQL, responsável pela persistência.

A dockerização do frontend tem dois objetivos: **produzir uma versão compilada da interface** e **disponibilizá-la por HTTP**, integrada à API, sem depender do servidor de desenvolvimento do Vite.

## 2. Desenvolvimento não é a mesma coisa que execução da versão compilada

### 2.1 Durante o desenvolvimento

O comando abaixo inicia o servidor de desenvolvimento do Vite:

```bash
pnpm --filter web dev
```

Esse servidor fornece atualização rápida durante alterações no código e, no CommonRoom, pode encaminhar `/api` para o backend por meio da configuração de proxy do Vite.

### 2.2 Durante a construção para produção

O `package.json` do frontend define:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  }
}
```

Ao executar:

```bash
pnpm --filter web build
```

acontecem duas operações:

1. `tsc -b`: executa o build/verificação TypeScript conforme os arquivos de configuração do projeto;
2. `vite build`: gera os arquivos otimizados da aplicação, normalmente em `apps/web/dist/`.

A pasta `dist` contém arquivos estáticos, como `index.html`, JavaScript e CSS. **O comando de build não mantém um servidor HTTP em execução.** Por isso, precisamos de um servidor para entregar esses arquivos ao navegador.

## 3. O que é Nginx e por que o utilizamos?

O **Nginx** é um software que pode funcionar como servidor web e como proxy reverso.

No CommonRoom, ele tem duas responsabilidades:

1. **Servir arquivos estáticos:** disponibilizar os arquivos gerados pelo Vite, permitindo abrir a interface React no navegador.
2. **Encaminhar chamadas à API:** receber URLs iniciadas por `/api/` e repassá-las ao serviço NestJS.

O React continua executando no **navegador do usuário**. O Nginx não executa os componentes React nem as regras de negócio: ele entrega os arquivos e encaminha requisições.

O Nginx não é a única alternativa possível (Caddy e Apache também poderiam cumprir esse papel), mas foi escolhido pela simplicidade da configuração e por permitir reunir frontend e API sob a mesma origem HTTP.

## 4. Dockerfile do frontend: multi-stage build

**Arquivo:** `apps/web/Dockerfile`

```dockerfile
# Etapa 1: construir os arquivos do React
FROM node:24-bookworm-slim AS build

WORKDIR /app
RUN corepack enable

# Arquivos do workspace necessários para instalar dependências
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile

# Código do frontend
COPY apps/web ./apps/web

# TypeScript + Vite geram apps/web/dist
RUN pnpm --filter web build

# Etapa 2: imagem que efetivamente servirá o site
FROM nginx:alpine

# Configuração HTTP e proxy reverso
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

# Somente os arquivos compilados passam para a imagem final
COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
```

### 4.1 Primeira etapa: Node.js

A etapa `AS build` usa Node.js para instalar dependências e executar o build. O `corepack enable` habilita o uso do gerenciador de pacotes definido no projeto; `pnpm install --frozen-lockfile` respeita o lockfile versionado.

Como o repositório é um **workspace pnpm**, copiamos os manifestos do workspace e dos pacotes antes de instalar as dependências. Isso permite instalar a partir da raiz do monorepo e aproveitar o cache das camadas Docker quando os manifestos não mudam.

### 4.2 Segunda etapa: Nginx

A segunda instrução `FROM` inicia uma nova etapa, com outra imagem base. O comando:

```dockerfile
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
```

copia o resultado compilado da primeira etapa. A imagem final **não precisa carregar as ferramentas de compilação do Node.js e do Vite**. Isso é o conceito de **multi-stage build**.

O `EXPOSE 80` documenta a porta em que o Nginx escuta dentro do container; ele **não publica a porta no computador**. A publicação acontece no Docker Compose.

## 5. Configuração do Nginx

**Arquivo:** `apps/web/nginx.conf`

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://api:3000;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 5.1 Entrega da interface

- `listen 80`: Nginx escuta a porta 80 **dentro do container**.
- `root /usr/share/nginx/html`: pasta onde copiamos o frontend compilado.
- `index index.html`: arquivo inicial da aplicação.
- `location /`: trata as demais rotas do frontend.
- `try_files $uri $uri/ /index.html`: tenta servir um arquivo existente e, caso não encontre, entrega `index.html`. Isso ajuda aplicações React com roteamento no navegador a lidar com acessos diretos a URLs internas.

### 5.2 Encaminhamento para o backend

```nginx
location /api/ {
    proxy_pass http://api:3000;
}
```

Essa regra identifica caminhos que começam com `/api/` e os encaminha ao NestJS.

O endereço `api:3000` é **interno à rede Docker**:

- `api` é o nome do serviço no Compose, resolvido pela rede Docker;
- `3000` é a porta em que o NestJS escuta **dentro do container**.

**Importante:** como o `proxy_pass` foi escrito sem uma barra final após `3000`, o caminho original é preservado. Assim, `/api/health` continua chegando como `/api/health` ao NestJS, que utiliza o prefixo global `/api`.

Os cabeçalhos `proxy_set_header` repassam informações úteis sobre o host, o IP de origem e o protocolo da requisição. Eles não substituem configurações adicionais de confiança em proxies que eventualmente sejam necessárias em um deploy público.

## 6. O que é proxy reverso?

Um **proxy reverso** é um servidor que recebe a requisição do cliente e decide se deve atendê-la diretamente ou encaminhá-la a um servidor interno.

No CommonRoom:

```text
Navegador
   |
   | http://localhost:8080
   v
Nginx (serviço web, porta interna 80)
   |                          |
   | GET /                   | GET /api/users
   v                          v
Arquivos React               NestJS (api:3000)
                                  |
                                  v
                             Prisma + PostgreSQL (db:5432)
```

Exemplo completo de uma chamada à API:

1. O React executa `fetch('/api/users')`.
2. O navegador solicita `http://localhost:8080/api/users`.
3. O Nginx reconhece `/api/` e encaminha a chamada para `http://api:3000/api/users`.
4. O NestJS processa a rota e, quando necessário, utiliza Prisma e PostgreSQL.
5. A resposta volta pelo Nginx ao navegador.

O Nginx **não substitui** o NestJS: ele organiza a entrada das requisições. A lógica da API permanece no backend.

## 7. Portas: 8080, 80, 3001, 3000 e 5432

A publicação de portas no Compose segue o formato:

```text
PORTA_NO_COMPUTADOR:PORTA_DENTRO_DO_CONTAINER
```

No CommonRoom:

| Serviço | Mapeamento local      | Interpretação                                                      |
| ------- | --------------------- | ------------------------------------------------------------------ |
| `web`   | `127.0.0.1:8080:80`   | O computador recebe em 8080 e entrega ao Nginx na porta 80.        |
| `api`   | `127.0.0.1:3001:3000` | O computador recebe em 3001 e entrega ao NestJS na porta 3000.     |
| `db`    | `127.0.0.1:5432:5432` | O computador recebe em 5432 e entrega ao PostgreSQL na porta 5432. |

A porta **8080 não é obrigatória**: foi uma escolha para disponibilizar a aplicação no computador sem ocupar a porta 80 local. A porta **3001 continua funcionando** como acesso direto à API enquanto estiver publicada.

Compare:

```bash
curl http://localhost:3001/api/health  # Acesso direto ao NestJS
curl http://localhost:8080/api/health  # Acesso via Nginx -> NestJS
```

Ambas as URLs podem retornar o mesmo JSON, mas percorrem caminhos diferentes.

### 7.1 `localhost` dentro e fora de um container

- No **computador**, `localhost:8080` aponta para a porta publicada pelo Compose.
- Dentro do **container web**, `localhost` aponta para o próprio container web, **não** para o NestJS.
- Para acessar a API a partir do Nginx, usamos `api:3000`, graças à resolução de nomes na rede do Compose.
- Para acessar o banco a partir do backend, usamos `db:5432`.

## 8. Por que a API pode ser acessada pela mesma origem do frontend?

Se a página é carregada de `http://localhost:8080` e o React faz:

```javascript
fetch('/api/users');
```

então o navegador envia a requisição para **a mesma origem**: `http://localhost:8080`. O Nginx encaminha internamente ao NestJS.

Sem o proxy, se o frontend em `localhost:8080` chamasse diretamente `localhost:3001`, haveria **origens diferentes**, pois a porta faz parte da definição de origem. Nesse caso, o navegador poderia exigir uma configuração apropriada de **CORS** no backend.

O proxy reverso simplifica esse cenário para as chamadas relativas `/api/...`. Ele **não elimina a necessidade de pensar em CORS** caso a aplicação futuramente faça requisições diretas a outras origens.

## 9. Integração no Docker Compose

**Trecho adicionado dentro de `services:` no `compose.yaml`:**

```yaml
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

O Compose agora coordena `web`, `api` e `db` na rede padrão do projeto (`commonroom_default`, na configuração atual).

**Observações importantes:**

- `depends_on: - api` determina a ordem de inicialização, mas **não garante que a API esteja pronta** para responder.
- `127.0.0.1` restringe a publicação das portas à interface local do computador, adequado ao ambiente de desenvolvimento atual.
- O frontend acessa a API pelo proxy do Nginx; não precisa conhecer a porta `3001` publicada no computador.
- A configuração do banco, volumes e migrações do Prisma continua sendo responsabilidade das etapas de infraestrutura/backend, não do Nginx.

## 10. Como construir, iniciar e validar

Execute os comandos na **raiz do repositório**.

### 10.1 Construir somente a imagem do frontend

```bash
docker build -f apps/web/Dockerfile -t commonroom-web:dev .
```

### 10.2 Validar a configuração do Compose

```bash
docker compose config --quiet
```

Se não houver erros:

```bash
docker compose up -d --build
```

### 10.3 Verificar os serviços

```bash
docker compose ps
```

Espera-se que os serviços `commonroom-web`, `commonroom-api` e `commonroom-db` estejam em execução; o banco possui healthcheck na configuração atual.

### 10.4 Testar frontend e proxy

```bash
# Verificar se o Nginx responde ao frontend
curl -I http://localhost:8080

# Verificar o proxy reverso até a API
curl http://localhost:8080/api/health

# Comparar com o acesso direto ao backend
curl http://localhost:3001/api/health
```

Resposta esperada do endpoint de saúde:

```json
{
  "status": "ok",
  "service": "commonroom-api"
}
```

Também é possível abrir `http://localhost:8080` no navegador.

## 11. Problemas comuns e diagnóstico

| Sintoma                                      | Possível causa                                  | Como investigar                                                                         |
| -------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| O build do frontend falha                    | Erro de TypeScript, dependência ou lockfile     | Verificar a saída de `docker build` e testar `pnpm --filter web build`.                 |
| `localhost:8080` não abre                    | Container web parado ou porta ocupada           | `docker compose ps` e `docker compose logs web`.                                        |
| Frontend abre, mas `/api/health` retorna 502 | Nginx não consegue alcançar a API               | `docker compose ps`, `docker compose logs api` e conferir `proxy_pass http://api:3000`. |
| `/api/health` retorna 404                    | Prefixo/rota incorreta ou regra de proxy errada | Conferir o prefixo global `/api` do NestJS e a configuração do Nginx.                   |
| Página interna do React falha ao atualizar   | Fallback de SPA ausente                         | Conferir `try_files $uri $uri/ /index.html`.                                            |
| Alteração no `nginx.conf` não aparece        | Imagem/container antigo ainda em uso            | Executar `docker compose up -d --build web`.                                            |
| React tenta chamar `localhost:3001`          | URL absoluta usada no frontend                  | Preferir `fetch('/api/...')` para usar o proxy na mesma origem.                         |

Comandos úteis:

```bash
docker compose logs web
docker compose logs api
docker compose ps
```

## 12. Decisões arquiteturais e limites

### Por que essa abordagem foi escolhida?

- **Simplicidade:** apenas um container adicional para servir o frontend.
- **Separação de responsabilidades:** Vite compila; Nginx serve; NestJS processa a API.
- **Imagem final mais enxuta:** o estágio final não precisa incluir o ambiente de build Node.js.
- **Integração simples:** o frontend pode usar caminhos relativos `/api/...`.
- **Facilidade de demonstração:** o projeto pode ser acessado por uma única URL local, `http://localhost:8080`.

### O que ainda não foi feito?

Esta etapa **não** configura um deploy público completo. Ainda será necessário avaliar, conforme o ambiente de hospedagem:

- HTTPS/TLS e domínio;
- publicação de portas e exposição direta da API e do banco;
- configuração de segredos e variáveis de ambiente;
- verificações de saúde e prontidão dos serviços;
- atualização e endurecimento das imagens;
- estratégias de deploy e persistência dos dados.

Não é necessário introduzir microserviços, Kubernetes ou ferramentas adicionais apenas para resolver essas necessidades iniciais.

## 13. Resumo conceitual

| Tecnologia/conceito | Responsabilidade no CommonRoom                         |
| ------------------- | ------------------------------------------------------ |
| React               | Interface executada no navegador.                      |
| Vite (`dev`)        | Servidor de desenvolvimento e atualização rápida.      |
| Vite (`build`)      | Geração dos arquivos estáticos otimizados.             |
| Docker multi-stage  | Separação entre ambiente de compilação e imagem final. |
| Nginx               | Entrega do frontend e proxy reverso.                   |
| Proxy reverso       | Encaminhamento de `/api/...` ao NestJS.                |
| NestJS              | Rotas, regras de negócio e acesso à camada de dados.   |
| Docker Compose      | Inicialização e rede entre `web`, `api` e `db`.        |

**Ideia principal:** não trocamos o NestJS pelo Nginx. Adicionamos um servidor web para entregar o frontend compilado e organizar a entrada das chamadas HTTP, mantendo cada serviço com uma responsabilidade clara.

---

**Referências internas sugeridas:** `docs/infraestrutura/docker.md`, `apps/web/Dockerfile`, `apps/web/nginx.conf`, `compose.yaml`, `apps/web/package.json`.
