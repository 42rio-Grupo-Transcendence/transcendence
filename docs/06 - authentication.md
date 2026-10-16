# Autenticação e gerenciamento de sessões — CommonRoom

> **Projeto:** CommonRoom (ft_transcendence)  
> **Escopo:** autenticação por email e senha, sessões, cookies, JWT e integração com o frontend  
> **Status:** documentação da implementação atual, com pendências explicitadas  
> **Última revisão:** outubro de 2026

## 1. Objetivo e visão geral

O CommonRoom utiliza autenticação baseada em **email e senha**, com **JWT de curta duração** para autenticar requisições e **refresh tokens opacos** para renovar o acesso. Os tokens são enviados ao navegador por **cookies HttpOnly**. As sessões são registradas no **PostgreSQL**, acessado pelo backend **NestJS** por meio do **Prisma**.

A existência de uma sessão no banco é verificada mesmo quando o JWT é válido. Isso permite invalidar o acesso após o logout, sem depender apenas da expiração do JWT.

### Componentes

| Componente | Responsabilidade |
| --- | --- |
| React + Vite (`apps/web`) | Formulários, chamadas HTTP e apresentação do estado de autenticação |
| `AuthController` (NestJS) | Endpoints, leitura e configuração de cookies, respostas HTTP |
| `AuthService` | Cadastro, verificação de credenciais, criação/revogação de sessões e rotação de refresh tokens |
| `JwtAuthGuard` | Validação do JWT e verificação da sessão no banco |
| `OriginGuard` | Verificação da origem de requisições que podem modificar dados |
| Prisma + PostgreSQL | Persistência de usuários e sessões |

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

### 4.5 Logout

1. O navegador chama `POST /api/auth/logout` com o access token.
2. O `JwtAuthGuard` verifica o JWT e a sessão.
3. O `AuthService` define `revokedAt` na sessão.
4. O controller limpa os cookies `access_token` e `refresh_token`.
5. A API responde `204 No Content`.

A sessão revogada não pode mais ser usada no guard nem na renovação. **A implementação atual exige access token válido para chamar logout**; se ele tiver expirado, o frontend precisará considerar a renovação antes de executar esse fluxo.

## 5. Endpoints

Prefixo global da API: `/api`.

| Método | Rota | Autenticação | Sucesso | Observações |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Não | `201 Created` | Cria usuário; retorna `id`, `username`, `email`, `createdAt` |
| `POST` | `/api/auth/login` | Não | `200 OK` | Retorna `{ user }` e configura dois cookies |
| `GET` | `/api/auth/me` | Access token + sessão | `200 OK` | Retorna `id`, `username`, `email`, `createdAt` |
| `POST` | `/api/auth/refresh` | Refresh cookie | `200 OK` | Rotaciona refresh token; retorna mensagem e novos cookies |
| `POST` | `/api/auth/logout` | Access token + sessão | `204 No Content` | Revoga sessão e limpa cookies |

Respostas de erro relevantes:

- `400 Bad Request`: entrada inválida, conforme DTO e validação global.
- `401 Unauthorized`: credenciais inválidas, token inválido/ausente, sessão inválida ou expirada.
- `403 Forbidden`: requisição bloqueada pela verificação de origem.
- `409 Conflict`: email ou username já cadastrado.

> As regras específicas de tamanho, formato e complexidade dos campos devem ser consultadas nos arquivos `register.dto.ts` e `login.dto.ts`. Elas não são reproduzidas aqui porque não foram verificadas nesta revisão.

## 6. Configuração dos cookies

| Cookie | Validade no navegador | `HttpOnly` | `SameSite` | `Path` |
| --- | --- | --- | --- | --- |
| `access_token` | 15 minutos | `true` | `lax` | `/` |
| `refresh_token` | 7 dias | `true` | `lax` | `/api/auth` |

Ambos usam `Secure` quando `NODE_ENV === 'production'`; em desenvolvimento HTTP local, essa opção fica desativada.

O `Path` do refresh token restringe seu envio automático às rotas sob `/api/auth`, mas **não é um mecanismo de isolamento de segurança equivalente a HttpOnly ou validação no servidor**.

**Atenção à produção:** cookies `Secure` exigem HTTPS no ambiente de produção. O funcionamento correto depende também do domínio, do proxy reverso e da topologia de deploy.

## 7. Proteção contra CSRF e origem

O `OriginGuard` está registrado globalmente. Na implementação atual:

- `GET`, `HEAD` e `OPTIONS` são permitidos pelo guard de origem.
- Em outros métodos, o cabeçalho `Origin` deve corresponder a `FRONTEND_ORIGIN`.
- Sem `Origin`, somente requisições com `Sec-Fetch-Site` igual a `same-origin` ou `none` são aceitas.
- Caso contrário, a API responde `403 Forbidden`.

No ambiente de desenvolvimento conhecido:

```dotenv
FRONTEND_ORIGIN=http://localhost:5173
```

`http://localhost:5173` e `http://127.0.0.1:5173` **são origens diferentes**, mesmo apontando para a mesma máquina. Por isso, o frontend deve ser aberto em `http://localhost:5173` enquanto essa configuração estiver em uso.

O guard constitui uma camada de defesa; sua política deve ser reavaliada no deploy, especialmente quanto a proxies, cabeçalhos encaminhados, domínios e comportamento dos navegadores. Não se deve desativá-lo apenas para contornar erros `403`.

## 8. Integração com React

O frontend utiliza `fetch()` para chamar os endpoints da API. Com o proxy do Vite, as requisições são feitas para caminhos relativos como `/api/auth/login`.

Exemplo:

```ts
const response = await fetch('/api/auth/login', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});

if (!response.ok) {
  throw new Error(`Falha no login: ${response.status}`);
}

const { user } = await response.json();
```

**Não é necessário salvar os tokens em `localStorage` ou `sessionStorage`.** O navegador gerencia os cookies HttpOnly.

Para restaurar o estado após recarregar a página, o React pode consultar `GET /api/auth/me`.

**Limitação atual:** o frontend apresentado até aqui consulta `/auth/me` no carregamento, mas a **renovação automática do access token expirado ainda está pendente**. O cliente deverá, com cuidado para evitar loops, tentar `/api/auth/refresh` quando apropriado e repetir a requisição original uma única vez. Erros de rede não devem ser tratados indistintamente como logout.

## 9. Variáveis de ambiente e execução local

As configurações relevantes incluem:

| Variável | Finalidade |
| --- | --- |
| `DATABASE_URL` | Conexão do Prisma com PostgreSQL |
| `JWT_ACCESS_SECRET` | Segredo usado para assinar/verificar o access token |
| `FRONTEND_ORIGIN` | Origem autorizada pelo `OriginGuard` |
| `NODE_ENV` | Entre outros comportamentos, controla `Secure` dos cookies |

**Nunca comitar valores reais de segredos** ou o arquivo `.env` com credenciais. Manter apenas exemplos sem dados sensíveis em `.env.example`.

Na raiz do monorepo, com banco e dependências preparados:

```bash
set -a
source apps/api/.env
set +a
pnpm dev:api
```

Em outro terminal:

```bash
pnpm --filter web dev
```

Acessar `http://localhost:5173`. O proxy do Vite deve encaminhar `/api` para o NestJS na porta configurada (no ambiente atual, tipicamente `3000`).

## 10. Testes e cobertura

O projeto possui testes unitários para serviços e guards, além de testes e2e HTTP específicos de autenticação com dependências simuladas.

Comandos:

```bash
pnpm --filter api test --runInBand
pnpm --filter api test:e2e --runInBand auth.e2e-spec.ts
pnpm --filter api test:cov
pnpm --filter api build
pnpm --filter web build
```

O comando `test:cov` gera um resumo no terminal e um relatório HTML em `apps/api/coverage/index.html`. Os testes e2e executados separadamente **não entram automaticamente** nesse relatório de cobertura.

A cobertura não substitui testes de integração com banco real, verificação de cookies no navegador e testes do deploy.

## 11. Decisões arquiteturais

| Decisão | Motivo |
| --- | --- |
| Argon2id para senhas | Evitar armazenamento reversível de senhas |
| JWT de 15 minutos | Limitar o período de validade do access token |
| Refresh token opaco e aleatório | Permitir renovação sem reutilizar o JWT |
| Armazenar somente hash do refresh token | Reduzir exposição caso o banco seja acessado indevidamente |
| Sessões persistidas no PostgreSQL | Possibilitar revogação e múltiplas sessões por usuário |
| Verificar sessão a cada acesso protegido | Rejeitar JWT ainda válido após revogação |
| Cookies HttpOnly | Evitar leitura direta dos tokens pelo JavaScript |
| Rotação condicional de refresh token | Evitar consumo simultâneo bem-sucedido do mesmo token |
| Prisma + banco existente | Reaproveitar a infraestrutura do projeto sem serviço extra |

## 12. Limitações e próximos passos

### Já implementado no backend

- Cadastro com hash Argon2id e tratamento de duplicidade.
- Login com criação de sessão e emissão de JWT e refresh token.
- Cookies HttpOnly com `SameSite=Lax`.
- Perfil autenticado com verificação da sessão.
- Refresh token com rotação e atualização condicional.
- Logout com revogação de sessão e limpeza de cookies.
- `OriginGuard` para requisições que modificam dados.
- Testes unitários de autenticação e testes e2e isolados.

### Pendente ou recomendado revisar

- Renovação automática da sessão no React, inclusive tratamento de expiração e falhas de rede.
- Testes de integração reais com PostgreSQL e cenários completos no navegador.
- Rate limiting e mitigação de tentativas repetidas de login.
- Limpeza periódica de sessões expiradas/revogadas, se necessária.
- Política para reutilização suspeita de refresh token (atualmente rejeitada sem revogar automaticamente a sessão).
- Revisão de cookies, origem, proxy e HTTPS no ambiente de produção.
- Definição de comportamento de logout quando o access token já expirou.
- Revisão da exposição de endpoints públicos e dos dados retornados por eles.

## 13. Referências no código

- `apps/api/src/auth/auth.controller.ts`
- `apps/api/src/auth/auth.service.ts`
- `apps/api/src/auth/refresh-token.util.ts`
- `apps/api/src/auth/guards/jwt-auth.guard.ts`
- `apps/api/src/auth/guards/origin.guard.ts`
- `apps/api/src/auth/dto/register.dto.ts`
- `apps/api/src/auth/dto/login.dto.ts`
- `apps/api/prisma/schema.prisma` (confirmar caminho do schema no repositório)
- `apps/web/src/lib/auth-api.ts`
- `apps/web/src/App.tsx`

---

**Manutenção:** atualizar este documento quando mudarem os contratos HTTP, as regras de sessão, os cookies, as variáveis de ambiente ou o fluxo do frontend. Não registrar segredos nem tokens reais em exemplos, logs ou capturas de tela.
