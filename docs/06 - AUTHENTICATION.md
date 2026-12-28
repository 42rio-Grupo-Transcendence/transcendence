# Autenticação e gerenciamento de sessões — CommonRoom

> **Projeto:** CommonRoom (ft_transcendence)  
> **Escopo:** autenticação por email e senha, sessões, cookies, JWT e integração com o frontend  
> **Status:** documentação da implementação atual, com pendências explicitadas  
> **Última revisão:** 22 de novembro de 2026  
> **Subida integrada:** [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md) (`make up`)

## 1. Objetivo e visão geral

O CommonRoom utiliza autenticação baseada em **email e senha**, com **JWT de curta duração** para autenticar requisições e **refresh tokens opacos** para renovar o acesso. Os tokens são enviados ao navegador por **cookies HttpOnly**. As sessões são registradas no **PostgreSQL**, acessado pelo backend **NestJS** por meio do **Prisma**.

A existência de uma sessão no banco é verificada mesmo quando o JWT é válido. Isso permite invalidar o acesso após o logout, sem depender apenas da expiração do JWT.

### Comportamento atual em uma leitura

- O cadastro cria o usuário; o login cria uma sessão e configura os cookies.
- Antes de decidir entre a tela autenticada e a apresentação inicial, o React consulta `/api/auth/me` e mantém a indicação de carregamento.
- Se uma requisição protegida retornar `401`, o cliente tenta renovar a sessão e repete a requisição original **uma única vez**.
- O refresh é acionado por uma resposta `401`; **não há temporizador de renovação a cada 15 minutos**.
- A sessão tem duração máxima de sete dias desde o login, mesmo que os tokens sejam renovados.

### Componentes

| Componente                                       | Responsabilidade                                                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| React (`apps/web/src/App.tsx`)                   | Formulários, verificação inicial da sessão e apresentação do estado de autenticação                               |
| Cliente HTTP (`apps/web/src/lib/api.ts`)         | Tipos, `ApiError`, chamadas com cookies e refresh automático                                                      |
| Compatibilidade (`apps/web/src/lib/auth-api.ts`) | Reexporta o cliente e os tipos de `api.ts`, sem implementação duplicada                                           |
| `AuthController` (NestJS)                        | Endpoints, leitura e configuração de cookies, respostas HTTP                                                      |
| `AuthService`                                    | Cadastro, verificação de credenciais, criação/revogação de sessões e rotação de refresh tokens                    |
| `JwtAuthGuard`                                   | Validação do JWT e verificação da sessão no banco; exportado pelo `AuthModule` para outros domínios (ex.: clubes) |
| `OriginGuard`                                    | Verificação da origem de requisições que podem modificar dados                                                    |
| Prisma + PostgreSQL                              | Persistência de usuários e sessões                                                                                |

```mermaid
flowchart LR
    A[React / Navegador] -->|HTTP /api/auth| B[AuthController]
    B --> C[AuthService]
    C --> D[Prisma]
    D --> E[(PostgreSQL)]
    B -->|Set-Cookie HttpOnly| A
    F[JwtAuthGuard] -->|Verifica sessão| D
```

## 2. Conceitos fundamentais

### 2.1 Senha e hash

A senha enviada no cadastro **não é armazenada em texto puro**. O backend gera um hash com **Argon2id**, e o campo persistido é `passwordHash`. No login, `argon2.verify()` compara a senha fornecida com o hash armazenado.

### 2.2 Access token (JWT)

O **access token** é um JWT assinado pelo backend, com validade configurada de **15 minutos**. Seu payload inclui:

```json
{
  "sub": "id-do-usuario",
  "sid": "id-da-sessao"
}
```

- `sub`: identificador do usuário.
- `sid`: identificador da sessão.

O JWT **não é usado como fonte única de autorização**: o `JwtAuthGuard` também consulta a sessão correspondente no PostgreSQL.

### 2.3 Refresh token

O **refresh token não é um JWT**. Ele é um valor opaco no formato:

```text
<sessionId>.<secret-aleatorio-em-hex>
```

O segredo contém 32 bytes aleatórios, representados por 64 caracteres hexadecimais. O banco armazena **somente o hash SHA-256 do token completo** em `refreshTokenHash`.

Na renovação, o backend valida o token e substitui seu hash por outro, tornando o token anterior inutilizável após a rotação bem-sucedida.

### 2.4 Cookies HttpOnly

O navegador recebe os tokens em cookies com `HttpOnly`, de modo que o JavaScript da aplicação não pode ler seus valores diretamente. O React usa `fetch()` com `credentials: 'include'` para enviar e receber cookies.

`HttpOnly` reduz a exposição direta dos tokens em cenários de XSS, mas **não elimina os riscos de XSS ou CSRF**.

### 2.5 Sessão

Cada login cria uma sessão independente, identificada por um UUID. A sessão permite controlar expiração e revogação. Dois logins do mesmo usuário criam sessões distintas.

## 3. Modelo de dados

Os campos relevantes do Prisma são:

```prisma
model User {
  id           String    @id @default(uuid())
  username     String    @unique
  email        String    @unique
  passwordHash String
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  sessions     Session[]
}

model Session {
  id               String    @id @default(uuid())
  userId           String
  refreshTokenHash String
  expiresAt        DateTime
  revokedAt        DateTime?
  createdAt        DateTime  @default(now())
  user             User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}
```

- `revokedAt = null`: sessão não revogada.
- `expiresAt`: limite de validade da sessão.
- `refreshTokenHash`: hash do refresh token atualmente válido para aquela sessão.
- `onDelete: Cascade`: ao excluir um usuário, suas sessões relacionadas são excluídas.

**Importante:** a implementação atual cria a sessão com expiração de sete dias no login. A renovação troca o refresh token, mas **não estende `Session.expiresAt`**. Portanto, os sete dias são um limite absoluto para aquela sessão.

## 4. Fluxos de autenticação

### 4.1 Cadastro

1. O React envia `username`, `email` e `password` para `POST /api/auth/register`.
2. O NestJS valida o DTO de entrada.
3. O `AuthService` normaliza o email (`trim()` e letras minúsculas).
4. A senha é transformada em hash Argon2id.
5. O Prisma cria o usuário e retorna apenas os campos públicos selecionados.
6. Em caso de conflito de unicidade (`P2002`), a API responde `409 Conflict`.

O cadastro **não inicia automaticamente uma sessão**. Após cadastrar, o usuário deve fazer login.

### 4.2 Login

```mermaid
sequenceDiagram
    participant N as Navegador / React
    participant A as NestJS / AuthService
    participant DB as PostgreSQL
    N->>A: POST /api/auth/login (email, senha)
    A->>DB: Buscar usuário pelo email
    DB-->>A: Usuário e passwordHash
    A->>A: Verificar senha com Argon2id
    A->>A: Gerar sessionId e refresh token
    A->>DB: Criar Session com hash do refresh token
    A->>A: Assinar JWT (sub, sid)
    A-->>N: 200 { user } + Set-Cookie (2 cookies)
```

O controller retorna `{ "user": { ... } }` e configura os cookies; **não retorna os tokens no corpo JSON**.

Se o email não existir ou a senha estiver incorreta, o backend responde `401 Unauthorized` com mensagem genérica de credenciais inválidas.

### 4.3 Acessar uma rota protegida

Exemplo: `GET /api/auth/me`.

1. O navegador envia automaticamente o cookie `access_token`.
2. O `JwtAuthGuard` extrai o token do cookie.
3. O `JwtService` verifica a assinatura e a validade do JWT.
4. O guard exige `sub` e `sid` como strings.
5. O Prisma busca a sessão por `sid`.
6. O guard rejeita a requisição se a sessão não existir, pertencer a outro usuário, estiver revogada ou expirada.
7. Em caso de sucesso, o guard atribui `request.user = { id, sessionId }`.
8. O controller retorna o perfil do usuário.

Um JWT válido **não basta** se a sessão correspondente tiver sido revogada.

### 4.4 Renovação (refresh)

```mermaid
sequenceDiagram
    participant N as Navegador / React
    participant A as NestJS / AuthService
    participant DB as PostgreSQL
    N->>A: POST /api/auth/refresh (cookie refresh_token)
    A->>DB: Buscar Session pelo ID do token
    DB-->>A: Sessão e hash armazenado
    A->>A: Validar formato, expiração, revogação e hash
    A->>A: Gerar novo refresh token
    A->>DB: updateMany condicional com hash antigo
    alt Exatamente uma sessão atualizada
        A->>A: Assinar novo access token
        A-->>N: 200 + novos cookies
    else Nenhuma sessão atualizada
        A-->>N: 401 Unauthorized
    end
```

A comparação dos hashes usa `timingSafeEqual()` após verificar o comprimento. A atualização condicional exige que o hash antigo ainda esteja armazenado, que a sessão não esteja revogada e que ainda não tenha expirado.

Isso impede que duas renovações concorrentes consumam com sucesso o mesmo token antigo. A reutilização de um token já substituído é rejeitada, **mas a implementação atual não revoga automaticamente toda a sessão ao detectar essa reutilização**.

O endpoint de refresh não exige access token válido: a autenticação dessa operação depende do cookie `refresh_token`, da sessão e da verificação de origem. O corpo de sucesso é:

```json
{ "message": "Session refreshed successfully" }
```

O controller reemite ambos os cookies. O `maxAge` do cookie de refresh volta a ser sete dias, mas o limite absoluto em `Session.expiresAt` permanece inalterado.

### 4.5 Logout

1. O navegador chama `POST /api/auth/logout` com o access token.
2. O `JwtAuthGuard` verifica o JWT e a sessão.
3. O `AuthService` define `revokedAt` na sessão.
4. O controller limpa os cookies `access_token` e `refresh_token`.
5. A API responde `204 No Content`.

A sessão revogada não pode mais ser usada no guard nem na renovação. O endpoint exige access token válido, mas `authApi.logout()` já utiliza o refresh automático: se o primeiro logout retornar `401`, o cliente renova a sessão e repete o `POST` uma vez.

O React limpa o usuário e os campos do formulário somente após o sucesso do logout. Se o refresh ou o logout falhar, mantém o estado atual e apresenta o erro. A operação revoga apenas a sessão associada ao JWT recebido; outros logins do usuário continuam independentes.

## 5. Endpoints

Prefixo global da API: `/api`.

| Método | Rota                 | Autenticação          | Sucesso          | Observações                                                  |
| ------ | -------------------- | --------------------- | ---------------- | ------------------------------------------------------------ |
| `POST` | `/api/auth/register` | Não                   | `201 Created`    | Cria usuário; retorna `AuthUser` (`id`, `username`, `email`) |
| `POST` | `/api/auth/login`    | Não                   | `200 OK`         | Retorna `{ user }` e configura dois cookies                  |
| `GET`  | `/api/auth/me`       | Access token + sessão | `200 OK`         | Retorna `AuthUser` (`id`, `username`, `email`)               |
| `POST` | `/api/auth/refresh`  | Refresh cookie        | `200 OK`         | Rotaciona refresh token; retorna mensagem e novos cookies    |
| `POST` | `/api/auth/logout`   | Access token + sessão | `204 No Content` | Revoga sessão e limpa cookies                                |

Respostas de erro relevantes:

- `400 Bad Request`: entrada inválida, conforme DTO e validação global.
- `401 Unauthorized`: credenciais inválidas, token inválido/ausente, sessão inválida ou expirada.
- `403 Forbidden`: requisição bloqueada pela verificação de origem.
- `409 Conflict`: email ou username já cadastrado.

### Validação de entrada

O `ValidationPipe` global usa `whitelist: true`, `forbidNonWhitelisted: true` e `transform: true`. Campos extras no corpo são rejeitados, além das validações definidas nos DTOs:

| Operação | Campo      | Regra no backend                                                 |
| -------- | ---------- | ---------------------------------------------------------------- |
| Cadastro | `username` | String de 3 a 30 caracteres; somente letras ASCII, números e `_` |
| Cadastro | `email`    | Email válido, com no máximo 254 caracteres                       |
| Cadastro | `password` | String de 12 a 128 caracteres                                    |
| Login    | `email`    | Email válido                                                     |
| Login    | `password` | String de 1 a 128 caracteres                                     |

A senha de cadastro não exige combinações específicas de maiúsculas, números ou símbolos. O serviço normaliza o email antes de persistir ou buscar o usuário; não normaliza o username nem a senha. A validação do DTO ocorre antes dessa normalização, portanto ela não garante a aceitação de um email enviado com espaços.

### Formatos de resposta

- Cadastro e perfil: `{ id, username, email }` (`AuthUser` em `@commonroom/contracts`; sem `createdAt` nem `passwordHash`).
- Login: `{ user: { id, username, email } }`.
- Refresh: `{ message: "Session refreshed successfully" }`.
- Logout: resposta sem corpo (`204`).

O `select` de `register` e `getProfile` alinha-se a `AuthUser`. A listagem `GET /api/users` continua a incluir `createdAt` (não é o tipo `AuthUser`).

## 6. Configuração dos cookies

| Cookie          | Validade no navegador | `HttpOnly` | `SameSite` | `Path`      |
| --------------- | --------------------- | ---------- | ---------- | ----------- |
| `access_token`  | 15 minutos            | `true`     | `lax`      | `/`         |
| `refresh_token` | 7 dias                | `true`     | `lax`      | `/api/auth` |

Ambos usam `Secure` quando `NODE_ENV === 'production'`; em desenvolvimento HTTP local, essa opção fica desativada.

O `Path` do refresh token restringe seu envio automático às rotas sob `/api/auth`, mas **não é um mecanismo de isolamento de segurança equivalente a HttpOnly ou validação no servidor**.

**Atenção à produção:** cookies `Secure` exigem HTTPS no ambiente de produção. O funcionamento correto depende também do domínio, do proxy reverso e da topologia de deploy.

## 7. Proteção contra CSRF e origem

O `OriginGuard` está registrado globalmente. Na implementação atual:

- `GET`, `HEAD` e `OPTIONS` são permitidos pelo guard de origem.
- Em outros métodos, o cabeçalho `Origin` deve corresponder a `FRONTEND_ORIGIN`.
- Sem `Origin`, somente requisições com `Sec-Fetch-Site` igual a `same-origin` ou `none` são aceitas.
- Caso contrário, a API responde `403 Forbidden`.

As origens utilizadas pelos arquivos de configuração do repositório são:

| Ambiente                 | Endereço no navegador   | Configuração da origem permitida                                   |
| ------------------------ | ----------------------- | ------------------------------------------------------------------ |
| React/Vite e API locais  | `http://localhost:5173` | `FRONTEND_ORIGIN` em `apps/api/.env` (ver `apps/api/.env.example`) |
| Docker Compose com Nginx | `http://localhost:8080` | `FRONTEND_ORIGIN` em `infra/.env` (ver `infra/.env.example`)       |

A comparação de `Origin` é exata: protocolo, hostname e porta devem coincidir. `http://localhost:5173` e `http://127.0.0.1:5173` são origens diferentes. Usar `127.0.0.1` com a configuração de `localhost` pode permitir o `GET /auth/me`, mas bloquear o `POST /auth/refresh` com `403`.

Os cookies também são associados ao hostname: um login feito em `localhost` não disponibiliza cookies em `127.0.0.1`. Cookies não são isolados por porta; aplicações nos dois endereços de `localhost` podem compartilhar cookies com o mesmo nome e caminho.

O `OriginGuard` também se aplica a cadastro e login. Em chamadas manuais com `curl` ou ferramentas semelhantes, envie um `Origin` permitido:

```bash
# Stack Docker (FRONTEND_ORIGIN=http://localhost:8080)
curl -s -X POST http://127.0.0.1:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:8080' \
  -d '{"email":"admin@commonroom.local","password":"AdminPass123!"}'
```

No ambiente Vite local, use `Origin: http://localhost:5173`. Contas de demo vêm de `make seed` (ver guia / doc de Postgres+Prisma). Não há configuração de CORS em `main.ts`: a integração atual usa o proxy do Vite ou o Nginx para apresentar frontend e API na mesma origem do navegador.

## 8. Integração com React e refresh automático

### 8.1 Cliente único de API

`apps/web/src/lib/api.ts` concentra:

- Os tipos `AuthUser`, `LoginCredentials`, `RegisterData` e `LoginResponse`.
- A classe `ApiError`, com a propriedade `status`.
- A função genérica `apiRequest<T>()`.
- O objeto `authApi`, com `register`, `login`, `me`, `refresh` e `logout`.

`apps/web/src/lib/auth-api.ts` reexporta esses símbolos para preservar os imports existentes. Não define outro cliente nem outra classe de erro.

As chamadas usam caminhos relativos com o prefixo `/api`, `credentials: 'include'` e `Content-Type: application/json`. O cliente trata `204` como `undefined`; nas demais respostas de sucesso, lê o JSON. Não armazena tokens em `localStorage` ou `sessionStorage`.

Exemplo com a API utilizada pela interface:

```ts
import { authApi } from './lib/auth-api';

const { user } = await authApi.login({ email, password });
const profile = await authApi.me();
await authApi.logout();
```

### 8.2 Restauração da sessão antes da tela autenticada

Ao montar `App.tsx`, `checkSession()` executa `authApi.me()`. Enquanto essa promessa está pendente, o painel exibe “Verificando sua sessão”. O estado `loading` só é desativado depois da conclusão, incluindo eventual refresh e repetição de `/me`.

```mermaid
sequenceDiagram
    participant UI as App.tsx
    participant C as api.ts
    participant API as NestJS
    UI->>C: authApi.me()
    Note over UI: Exibe carregamento
    C->>API: GET /api/auth/me
    API-->>C: 401 (access token expirado ou ausente)
    C->>API: POST /api/auth/refresh com cookies
    alt Refresh aceito
        API-->>C: 200 + novos cookies
        C->>API: GET /api/auth/me (uma repetição)
        API-->>C: 200 + perfil
        C-->>UI: Usuário autenticado
    else Refresh rejeitado ou indisponível
        API-->>C: Erro
        C-->>UI: ApiError
        Note over UI: Define user como null
    end
    Note over UI: Encerra carregamento
```

Se `/me` já responder `200`, não há refresh. Se a repetição também falhar, o cliente propaga o erro; não inicia outro ciclo de renovação.

**Limitação da interface atual:** o `catch` de `checkSession()` define `user = null` para qualquer falha, incluindo rede e `403`, sem mostrar a causa nessa tela. Isso altera o estado apresentado pelo React; não executa logout nem revoga a sessão no banco.

### 8.3 Regras de renovação e concorrência

| Situação                                                       | Comportamento do cliente                                                |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Requisição protegida retorna `401`                             | Aguarda refresh e repete a chamada uma vez, preservando método e opções |
| Login ou cadastro retorna erro                                 | Propaga o erro, sem refresh automático                                  |
| `/auth/refresh` retorna `401`                                  | Propaga o erro, sem renovar recursivamente                              |
| Refresh falha por rede, `403` ou outro erro                    | Propaga a falha, sem repetir a requisição protegida                     |
| Requisição retorna erro diferente de `401`                     | Propaga o erro, sem refresh automático                                  |
| Várias chamadas recebem `401` enquanto há refresh em andamento | Compartilham a mesma `refreshPromise`                                   |
| Refresh termina, com sucesso ou erro                           | Limpa `refreshPromise`, permitindo nova tentativa em chamadas futuras   |

`apiRequest()` habilita a tentativa de refresh por padrão. Login, cadastro e a própria chamada de refresh passam `false` como terceiro argumento. O método público `authApi.refresh()` também utiliza a promessa compartilhada.

O compartilhamento vale para chamadas que encontram uma renovação em andamento na mesma instância do módulo JavaScript. Não há coordenação entre abas, nem garantia de agrupar respostas `401` que cheguem após a conclusão dessa promessa. A rotação condicional no backend continua sendo a proteção contra consumo concorrente do mesmo refresh token.

### 8.4 Erros apresentados pelo cliente

O cliente usa mensagens próprias em português, sem repassar o corpo de erro retornado pelo backend:

| `ApiError.status` | Significado no cliente                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `0`               | O `fetch` falhou, por exemplo por indisponibilidade de rede ou da API; não é um status HTTP |
| `400`             | Dados inválidos                                                                             |
| `401`             | Credenciais inválidas ou sessão expirada                                                    |
| `403`             | Acesso bloqueado; a mensagem atual sugere `http://localhost:5173`                           |
| `409`             | Email ou username já cadastrado                                                             |
| Outros            | Mensagem genérica com o status HTTP                                                         |

A mensagem de `403` está fixa para o endereço do Vite. No ambiente Docker, confira a origem real (`http://localhost:8080`) em vez de seguir essa mensagem literalmente.

## 9. Variáveis de ambiente e execução

| Variável            | Uso no código                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`      | Conexão do Prisma com PostgreSQL                                                                                |
| `JWT_ACCESS_SECRET` | Assinatura e verificação do JWT; a API recusa inicialização se estiver ausente                                  |
| `FRONTEND_ORIGIN`   | Origem permitida nos métodos verificados pelo `OriginGuard`; ausência causa erro de configuração nesses métodos |
| `NODE_ENV`          | `production`: cookies `Secure` e logger JSON na API; caso contrário, logger Nest textual                        |
| `PORT`              | Porta do NestJS; padrão `3000`                                                                                  |

### 9.1 Desenvolvimento com Vite

Com dependências, banco e migrations preparados, configure `apps/api/.env` usando `apps/api/.env.example` como referência:

```dotenv
DATABASE_URL="postgresql://commonroom:SENHA_LOCAL@localhost:5432/commonroom"
JWT_ACCESS_SECRET=substitua_por_um_segredo_aleatorio
FRONTEND_ORIGIN=http://localhost:5173
```

Use a senha real do seu banco e um segredo privado; os valores acima são marcadores. O `ConfigModule.forRoot()` carrega o `.env` no diretório da API quando ela é iniciada pelos scripts do pacote. Não é necessário executar `source` manualmente nesse fluxo.

Na raiz, em terminais separados:

```bash
pnpm dev:api
```

```bash
pnpm dev:web
```

Acesse `http://localhost:5173`. O proxy de `apps/web/vite.config.ts` encaminha `/api` para `http://localhost:3000`, preservando o prefixo. Se o Vite usar outra porta, ajuste a origem permitida. Se alterar a porta da API, ajuste também o destino do proxy.

### 9.2 Docker Compose com Nginx

A configuração de runtime do Compose está em **`infra/.env`** (modelo: `infra/.env.example`). Variáveis usadas pelo serviço `api`:

- `JWT_ACCESS_SECRET` — obrigatório
- `FRONTEND_ORIGIN` — tipicamente `http://localhost:8080`
- `POSTGRES_*` — usados para montar `DATABASE_URL` com host interno **`postgres`**

Não é necessário `apps/api/.env` para o fluxo `make up`. Esse arquivo continua útil só quando a API roda no host (`pnpm dev:api`).

```bash
cp infra/.env.example infra/.env   # se ainda não existir
make up
```

Acesse `http://localhost:8080`. O Nginx (`infra/nginx`) encaminha `/api/` para `http://api:3000`, preservando o prefixo. A porta da API **não** é publicada no host.

O Dockerfile em `infra/api` não define `NODE_ENV=production`; cookies `Secure` e o logger JSON (`JsonLogger` em `apps/api/src/main.ts`) dependem do valor efetivo de `NODE_ENV`. O Compose local usa HTTP e logs Nest textuais. Em produção, prepare HTTPS antes de validar cookies `Secure`.

Banco e migrations: [Prisma e migrations](05%20-%20PRISMA_MIGRATIONS.md). Proxy: [Frontend com Docker e Nginx](04%20-%20DOCKER_FRONTEND_NGINX.md).

## 10. Testes e diagnóstico

### 10.1 Testes existentes

| Arquivo                                           | Escopo verificado                                                                                                                                          |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/auth/auth.service.spec.ts`          | Cadastro, duplicidade, login, sessões independentes, refresh válido e rejeição de tokens inválidos, revogados, expirados ou substituídos                   |
| `apps/api/src/auth/guards/jwt-auth.guard.spec.ts` | JWT e sessão válidos; rejeição de token ausente/inválido e sessão inexistente, de outro usuário, revogada ou expirada                                      |
| `apps/api/src/auth/guards/origin.guard.spec.ts`   | Leitura sem `Origin`, POST autorizado e bloqueio de origem indevida ou contexto insuficiente                                                               |
| `apps/api/test/auth.e2e-spec.ts`                  | HTTP `401` para refresh sem cookie ou com token inválido, usando serviço simulado                                                                          |
| `apps/api/test/auth.db.e2e-spec.ts`               | Register + login com `AppModule` real, Postgres e header `Origin`; corpo sem `passwordHash` / `createdAt`                                                  |
| `apps/web/test/api.test.mjs`                      | Refresh após `401`, sessão válida sem refresh, falhas sem loop, nova tentativa após falha, login/cadastro sem refresh, concorrência, logout e erro de rede |

Há dois e2e de auth: o ficheiro `auth.e2e-spec.ts` continua isolado (controller + serviço simulado, sem `OriginGuard` nem Prisma). O ficheiro `auth.db.e2e-spec.ts` sobe o `AppModule` completo e fala com Postgres; corre na CI depois de `migrate deploy`. Nenhum dos dois substitui o fluxo completo de cookies no navegador. Os testes do frontend simulam `fetch` e usam o executor de testes nativo do Node; o ambiente do projeto usa Node.js 24 (`.nvmrc`).

Comandos na raiz:

```bash
# Testes unitários de autenticação e guards
pnpm --filter api test --runInBand auth

# Testes HTTP isolados do controller (mocks)
pnpm --filter api test:e2e -- --runInBand --testPathPattern=auth.e2e-spec.ts

# Register + login contra Postgres (precisa de DATABASE_URL)
pnpm --filter api test:e2e -- --runInBand auth.db.e2e-spec.ts

# Testes do cliente HTTP do frontend
pnpm --filter web test

# Cobertura unitária do backend
pnpm --filter api test:cov
```

O comando `test:cov` gera um resumo no terminal e um relatório HTML em `apps/api/coverage/index.html`. Os testes e2e executados separadamente não entram automaticamente nesse relatório.

### 10.2 Verificação manual do refresh no navegador

1. Abra o endereço correspondente ao ambiente e faça login.
2. Em DevTools → Network, ative a preservação do histórico das requisições.
3. Em Application/Storage → Cookies, remova **apenas** `access_token`, preservando `refresh_token`. Isso simula a ausência do cookie de acesso; para verificar a expiração real do JWT, aguarde os 15 minutos.
4. Recarregue a página.
5. Confira a sequência: `/api/auth/me` → `401`, `/api/auth/refresh` → `200`, `/api/auth/me` → `200`.
6. Verifique que o painel autenticado aparece e que os dois cookies foram emitidos novamente.
7. Faça logout: a chamada deve retornar `204`, limpar os cookies e encerrar a sessão. Recarregar deve manter a interface sem usuário autenticado.

Uma visita sem cookies pode gerar `/me` → `401` e `/refresh` → `401`; isso representa ausência de sessão. O navegador pode exibir esses status no console mesmo quando o cliente captura o erro. Em desenvolvimento, o `StrictMode` em `main.tsx` também pode executar o efeito inicial duas vezes; a promessa de refresh é compartilhada enquanto estiver em andamento.

### 10.3 Diagnóstico de falhas comuns

| Sintoma                                                              | O que verificar                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `/me` retorna `401`, refresh retorna `200`, novo `/me` retorna `200` | Fluxo esperado de recuperação do access token                                  |
| Refresh retorna `401`                                                | Cookie ausente, token substituído ou inválido, sessão expirada ou revogada     |
| Refresh, login ou logout retorna `403`                               | `Origin` da chamada e `FRONTEND_ORIGIN`, incluindo protocolo, hostname e porta |
| Login em `localhost` e acesso posterior por `127.0.0.1`              | Cookies pertencem a hosts diferentes; use o mesmo hostname e faça login nele   |
| Interface inicial aparece após falha de rede                         | `checkSession()` captura qualquer erro e define `user = null`                  |
| Cookie não é enviado                                                 | Host, `Path`, expiração e configuração `Secure`/HTTPS                          |
| API falha ao iniciar por segredo ausente                             | `JWT_ACCESS_SECRET` no ambiente efetivo da API                                 |
| Requisições falham ao conectar ou o Nginx retorna `502`              | API em execução e destino do proxy do Vite/Nginx                               |

## 11. Decisões arquiteturais

| Decisão                                      | Motivo                                                               |
| -------------------------------------------- | -------------------------------------------------------------------- |
| Argon2id para senhas                         | Evitar armazenamento reversível de senhas                            |
| JWT de 15 minutos                            | Limitar o período de validade do access token                        |
| Refresh token opaco e aleatório              | Permitir renovação sem reutilizar o JWT                              |
| Armazenar somente hash do refresh token      | Reduzir exposição caso o banco seja acessado indevidamente           |
| Sessões persistidas no PostgreSQL            | Possibilitar revogação e múltiplas sessões por usuário               |
| Verificar sessão a cada acesso protegido     | Rejeitar JWT ainda válido após revogação                             |
| Cookies HttpOnly                             | Evitar leitura direta dos tokens pelo JavaScript                     |
| Rotação condicional de refresh token         | Evitar consumo simultâneo bem-sucedido do mesmo token                |
| Refresh após `401` e uma única repetição     | Recuperar o acesso expirado sem criar loop de requisições            |
| Promessa de refresh compartilhada no cliente | Reduzir renovações simultâneas dentro da mesma instância do frontend |
| Prisma + banco existente                     | Reaproveitar a infraestrutura do projeto sem serviço extra           |

## 12. Limitações e próximos passos

### Já implementado no backend

- Cadastro com hash Argon2id e tratamento de duplicidade.
- Login com criação de sessão e emissão de JWT e refresh token.
- Cookies HttpOnly com `SameSite=Lax`.
- Perfil autenticado com verificação da sessão.
- Refresh token com rotação e atualização condicional.
- Logout com revogação de sessão e limpeza de cookies.
- `OriginGuard` para requisições que modificam dados.
- Testes unitários de autenticação, e2e isolado de refresh e e2e de register/login com Postgres.

### Já implementado no frontend

- Cliente HTTP e tipos centralizados em `api.ts`, com reexportação em `auth-api.ts`.
- Verificação inicial da sessão enquanto a interface exibe carregamento.
- Refresh automático após `401`, com uma única repetição da requisição original.
- Compartilhamento de refresh em andamento e liberação da promessa após sucesso ou falha.
- Login e cadastro sem tentativa automática de refresh.
- Logout com renovação automática quando necessário.
- Testes do cliente HTTP com `fetch` simulado.

### Limitações e pontos a revisar

- Distinguir sessão inválida de erro de rede ou origem na verificação inicial do React.
- Coordenação de refresh entre abas e tratamento de respostas `401` tardias.
- Mensagem de `403` do cliente fixa em `localhost:5173`, mesmo no ambiente Docker.
- Testes de integração reais com PostgreSQL e cenários completos no navegador.
- Rate limiting e mitigação de tentativas repetidas de login.
- Limpeza periódica de sessões expiradas/revogadas, se necessária.
- Política para reutilização suspeita de refresh token (atualmente rejeitada sem revogar automaticamente a sessão).
- Revisão de cookies, origem, proxy e HTTPS no ambiente de produção.
- Revisão da exposição de endpoints públicos: `GET /api/users` não usa `JwtAuthGuard` e retorna `id`, `username` e `createdAt`. A proteção de origem global não autentica rotas de leitura.

## 13. Referências no código

### Backend

- [Controller e cookies](../apps/api/src/auth/auth.controller.ts)
- [Serviço de autenticação e sessões](../apps/api/src/auth/auth.service.ts)
- [Geração e hash de refresh tokens](../apps/api/src/auth/refresh-token.util.ts)
- [Configuração do JWT](../apps/api/src/auth/auth.module.ts)
- [Guard de autenticação](../apps/api/src/auth/guards/jwt-auth.guard.ts)
- [Guard de origem](../apps/api/src/auth/guards/origin.guard.ts)
- [DTO de cadastro](../apps/api/src/auth/dto/register.dto.ts) e [DTO de login](../apps/api/src/auth/dto/login.dto.ts)
- [Prefixo, cookies e validação global](../apps/api/src/main.ts)
- [Carregamento de ambiente e guard global](../apps/api/src/app.module.ts)
- [Schema Prisma](../apps/api/prisma/schema.prisma)

### Frontend e infraestrutura

- [Cliente HTTP e refresh automático](../apps/web/src/lib/api.ts)
- [Reexportações de autenticação](../apps/web/src/lib/auth-api.ts)
- [Fluxo da interface](../apps/web/src/App.tsx)
- [Testes do cliente HTTP](../apps/web/test/api.test.mjs)
- [Proxy do Vite](../apps/web/vite.config.ts)
- [Docker Compose](../infra/docker-compose.yaml) e [proxy Nginx](../infra/nginx/conf/nginx.conf)
- [Exemplo de ambiente do Compose](../infra/.env.example)
- [Exemplo de ambiente da API no host](../apps/api/.env.example)
- [Makefile](../Makefile)

---

## Histórico deste documento

| Data       | Mudança                                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| 16/10/2026 | Documentação inicial do fluxo de autenticação                                                         |
| 22/11/2026 | Seção de execução Docker alinhada a `infra/.env`, host `postgres`, `make up` e Nginx em `infra/nginx` |
| 22/11/2026 | Exemplo `curl` de login com `Origin` no Compose (`:8080`) e referência ao seed                        |

**Manutenção:** atualizar este documento quando mudarem os contratos HTTP, as regras de sessão, os cookies, as variáveis de ambiente ou o fluxo do frontend. Usar exemplos sem segredos nem tokens reais.
