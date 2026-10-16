# CommonRoom — Documentação da configuração inicial

**Status:** fundação do monorepo concluída e testada  
**Atualizado em:** 14/10/2026  
**Público-alvo:** integrantes da equipe de desenvolvimento  
**Repositório de destino:** https://github.com/raqueljacques/CommonRoom

> **Escopo deste documento:** registrar o que foi configurado durante a preparação inicial do projeto. As informações sobre comandos e versões refletem o processo realizado na máquina de desenvolvimento; cada integrante deve validar seu próprio ambiente. Onde não houve confirmação do conteúdo exato de um arquivo, o documento apresenta uma configuração de referência, não uma auditoria do repositório.

## 1. Resumo executivo

Foi preparada a base técnica do CommonRoom em um **monorepo gerenciado pelo pnpm**, contendo duas aplicações independentes:

- **`apps/api`:** backend desenvolvido com **NestJS + TypeScript**, executado localmente na porta **3000**.
- **`apps/web`:** frontend desenvolvido com **React + TypeScript + Vite**, executado localmente na porta **5173**.

As duas aplicações já foram iniciadas com sucesso. O frontend fez uma requisição HTTP ao backend e exibiu a resposta na tela. Também foram configurados comandos de desenvolvimento na raiz do monorepo; o comando `pnpm build` funcionou, e um commit inicial foi realizado.

**Ainda não foram configurados:** banco de dados PostgreSQL, Prisma ORM, containers Docker, autenticação e funcionalidades de negócio.

## 2. Objetivos das decisões iniciais

O projeto é acadêmico, desenvolvido em equipe e com prazo limitado. Por isso, a configuração inicial prioriza:

- simplicidade de desenvolvimento e aprendizado;
- separação clara entre frontend e backend;
- instalação e execução padronizadas para a equipe;
- facilidade de manutenção e demonstração;
- possibilidade de adicionar banco de dados e infraestrutura sem reestruturar tudo.

A escolha de um monorepo **não** significa que a aplicação é um microsserviço. Trata-se de um único repositório com projetos separados.

## 3. Ambiente utilizado na configuração

A configuração foi feita em **Ubuntu via WSL**, em um computador Windows, usando o terminal Linux para os comandos de desenvolvimento.

### 3.1 Ferramentas instaladas ou utilizadas

| Ferramenta   | Versão utilizada na configuração | Finalidade                                                           |
| ------------ | -------------------------------- | -------------------------------------------------------------------- |
| WSL + Ubuntu | Não registrada                   | Ambiente Linux de desenvolvimento no Windows                         |
| Git          | Não registrada                   | Controle de versão e integração com GitHub                           |
| Node.js      | `v24.22.0`                       | Executar ferramentas JavaScript/TypeScript e o backend               |
| npm          | `11.19.1`                        | Gerenciador que acompanha o Node.js; usado no ambiente de instalação |
| nvm          | Não registrada                   | Gerenciar versões do Node.js no Ubuntu                               |
| pnpm         | `10.34.7`                        | Instalar dependências e administrar o monorepo                       |
| NestJS CLI   | Instalado via `@latest`          | Gerar a estrutura inicial do backend                                 |
| Vite         | Versão exata não registrada      | Servidor de desenvolvimento e build do frontend                      |
| React        | Versão exata não registrada      | Biblioteca de interfaces do frontend                                 |
| TypeScript   | Versão exata não registrada      | Tipagem estática no frontend e backend                               |

> As versões exatas de React, NestJS, Vite e TypeScript devem ser consultadas nos `package.json` e no `pnpm-lock.yaml` do repositório. Não é seguro deduzi-las apenas dos comandos de criação.

### 3.3 Por que usar nvm?

O **nvm (Node Version Manager)** permite instalar e selecionar versões do Node.js sem depender da instalação global do Windows. A configuração inicial utilizou Node.js `v24.22.0` no Ubuntu.

## 4. O que é um monorepo e como o pnpm entra nisso?

Um **monorepo** reúne diferentes aplicações e bibliotecas em um único repositório Git. No CommonRoom, frontend e backend estão em diretórios distintos, mas compartilham o fluxo de instalação e os comandos de desenvolvimento.

O **pnpm** é o gerenciador de pacotes escolhido. Com **workspaces**, ele reconhece os projetos dentro de `apps/` e, futuramente, `packages/`.

Benefícios práticos:

- um repositório para a equipe;
- instalação centralizada com `pnpm install`;
- um `pnpm-lock.yaml` na raiz para registrar a resolução de dependências;
- comandos específicos por aplicação com `pnpm --filter`;
- espaço para adicionar código compartilhado no futuro, sem criar um pacote prematuramente.

## 5. Estrutura atual do projeto

A estrutura abaixo representa os principais diretórios e arquivos criados. Arquivos auxiliares gerados pelas ferramentas foram omitidos para facilitar a leitura.

```text
CommonRoom/                     # Nome ilustrativo da raiz do repositório
├── apps/
│   ├── api/                    # Backend NestJS
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── app.controller.ts
│   │   │   └── app.service.ts  # Pode permanecer do scaffold
│   │   ├── test/
│   │   ├── package.json
│   │   ├── nest-cli.json
│   │   ├── tsconfig.json
│   │   └── ...
│   └── web/                    # Frontend React + Vite
│       ├── src/
│       │   ├── main.tsx
│       │   └── App.tsx
│       ├── index.html
│       ├── vite.config.ts
│       ├── package.json
│       └── ...
├── packages/                   # Reservado para código compartilhado futuro
├── docs/                       # Documentação do projeto
├── .gitignore
├── package.json                # Scripts e configuração da raiz
├── pnpm-workspace.yaml         # Declara os projetos do workspace
├── pnpm-lock.yaml              # Lockfile central
└── README.md
```

## 6. Sequência de configuração realizada

### 6.1 Preparação do ambiente

1. Foi utilizado o Ubuntu no WSL para executar o projeto.
2. O Node.js foi instalado/selecionado com o nvm.
3. O pnpm foi instalado e verificado.
4. Foi utilizado um diretório Git já clonado e foram criadas as pastas `apps/`, `packages/` e `docs/`.
5. Foi preparado o `package.json` da raiz e o arquivo `pnpm-workspace.yaml`.

Configuração de referência do workspace:

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### 6.2 Criação do backend NestJS

Comando utilizado a partir da raiz:

```bash
pnpm dlx @nestjs/cli@latest new apps/api --package-manager pnpm --skip-git
```

Durante a geração, foi escolhida a configuração **CommonJS (CJS) + Jest**, priorizando um ponto de partida conhecido e simples para o backend. O scaffold trouxe a organização inicial de módulos, controllers, serviços, testes e configurações TypeScript.

Primeiro teste executado:

```bash
pnpm --filter api start:dev
```

Resultado observado: o NestJS compilou sem erros e respondeu em `http://localhost:3000`.

### 6.3 Criação do frontend React + Vite

Comando utilizado:

```bash
pnpm create vite apps/web --template react-ts
pnpm install
pnpm --filter web dev
```

Resultado observado: a página inicial do Vite foi aberta com sucesso em `http://localhost:5173`.

**Por que React com Vite?** O React é a biblioteca que constrói a interface; o Vite fornece o servidor de desenvolvimento, atualização rápida durante alterações e geração dos arquivos de produção. Eles têm responsabilidades complementares.

### 6.4 Scripts centralizados na raiz

Foram preparados scripts para não precisar navegar manualmente entre os diretórios a cada execução. Configuração de referência do `package.json` raiz:

```json
{
  "name": "transcendence",
  "version": "0.1.0",
  "private": true,
  "packageManager": "pnpm@10.34.7",
  "scripts": {
    "dev:api": "pnpm --filter api start:dev",
    "dev:web": "pnpm --filter web dev",
    "build": "pnpm -r --if-present build",
    "test": "pnpm -r --if-present test",
    "lint": "pnpm -r --if-present lint"
  }
}
```

O nome `transcendence` no `package.json` é apenas um identificador de pacote e pode ser ajustado posteriormente para `commonroom`, se a equipe decidir. Não impede o funcionamento nem define o repositório remoto.

### 6.5 Primeiro endpoint no backend

Foi criada uma rota de verificação de funcionamento (_health check_). O controller implementado foi equivalente a:

```ts
import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'commonroom-api',
    };
  }
}
```

Em `apps/api/src/main.ts`, foi configurado o prefixo global:

```ts
app.setGlobalPrefix('api');
```

Assim, o endpoint completo é:

```text
GET http://localhost:3000/api/health
```

Resposta esperada:

```json
{
  "status": "ok",
  "service": "commonroom-api"
}
```

**Importante:** esse endpoint comprova que a aplicação responde. Ele ainda não verifica banco de dados ou serviços externos, pois esses componentes não foram instalados.

### 6.6 Proxy de desenvolvimento do Vite

No arquivo `apps/web/vite.config.ts`, foi configurado um proxy para encaminhar requisições com prefixo `/api` ao NestJS:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
```

O proxy permite que o frontend faça `fetch('/api/health')` sem codificar o endereço completo do backend. Durante o desenvolvimento, o servidor Vite recebe a requisição e a encaminha para a porta 3000.

**Limite:** esse proxy é uma facilidade do servidor de desenvolvimento do Vite. A configuração de produção ainda será definida.

### 6.7 Primeira integração frontend → backend

No `apps/web/src/App.tsx`, foi implementada uma consulta HTTP ao endpoint de saúde, usando:

- `fetch('/api/health')` para requisitar dados;
- `useEffect` para iniciar a consulta ao montar o componente;
- `useState` para armazenar a resposta e possíveis erros;
- tratamento de falhas HTTP;
- `AbortController` para cancelar a consulta durante a desmontagem.

Resultado confirmado na interface:

```text
CommonRoom
Nosso primeiro frontend conectado ao backend!
Status da API: ok
Serviço: commonroom-api
```

Fluxo da requisição:

```text
Navegador
   |
   | GET /api/health
   v
Vite (localhost:5173)
   |
   | proxy /api
   v
NestJS (localhost:3000)
   |
   | JSON { status: "ok", service: "commonroom-api" }
   v
React exibe o resultado na interface
```

### 6.8 Organização do Git e build

Foi orientada a criação de um `.gitignore` para excluir dependências, artefatos de compilação, logs, arquivos de ambiente e arquivos locais do editor/sistema operacional.

Também foi conferida a estratégia de manter **um lockfile do pnpm na raiz**.

O comando abaixo foi executado com sucesso:

```bash
pnpm build
```

Após o build, o usuário confirmou que **um commit foi criado**.

O repositório remoto desejado é:

```text
https://github.com/raqueljacques/CommonRoom.git
```

Para apontar o clone local a esse endereço, foi orientado:

```bash
git remote set-url origin https://github.com/raqueljacques/CommonRoom.git
```

## 7. Como executar o projeto em outra máquina

### Pré-requisitos

- Git;
- Node.js compatível com o projeto (na configuração inicial foi usado `v24.22.0`);
- pnpm `10.34.7` ou a versão fixada no `package.json`;
- terminal Linux/WSL recomendado para reproduzir o ambiente original.

### Clonar e instalar

Depois que o código estiver publicado no repositório CommonRoom:

```bash
git clone https://github.com/raqueljacques/CommonRoom.git
cd CommonRoom
pnpm install
```

### Iniciar o backend

Em um terminal na raiz:

```bash
pnpm dev:api
```

A API ficará disponível em:

```text
http://localhost:3000/api/health
```

### Iniciar o frontend

Em outro terminal na raiz:

```bash
pnpm dev:web
```

A interface ficará disponível em:

```text
http://localhost:5173
```

**Mantenha ambos os terminais abertos.** O frontend depende do backend para exibir o status da API.

### Compilar o projeto

```bash
pnpm build
```

### Verificações rápidas

| Verificação                        | Resultado esperado                         |
| ---------------------------------- | ------------------------------------------ |
| `pnpm install`                     | Dependências instaladas sem erros          |
| `pnpm dev:api`                     | NestJS iniciado na porta 3000              |
| `http://localhost:3000/api/health` | JSON com `status: "ok"`                    |
| `pnpm dev:web`                     | Vite iniciado na porta 5173                |
| `http://localhost:5173`            | Página CommonRoom exibindo o status da API |
| `pnpm build`                       | Compilação concluída sem erros             |

## 8. Responsabilidades de cada componente

| Componente | Responsabilidade atual                                                                       |
| ---------- | -------------------------------------------------------------------------------------------- |
| React      | Renderizar a interface e mostrar dados retornados pelo backend                               |
| TypeScript | Adicionar tipos e melhorar a manutenção do código                                            |
| Vite       | Servir o frontend durante o desenvolvimento, criar o build e fazer proxy local               |
| NestJS     | Receber requisições HTTP e devolver respostas JSON                                           |
| pnpm       | Instalar dependências, administrar workspaces e executar scripts                             |
| Git/GitHub | Versionar, compartilhar e revisar mudanças de código                                         |
| Jest       | Estrutura de testes escolhida no scaffold do NestJS; testes não foram detalhados nesta etapa |

## 9. Estado atual versus próximos passos

| Área                                     | Estado                            |
| ---------------------------------------- | --------------------------------- |
| Estrutura monorepo                       | **Concluída**                     |
| Backend NestJS                           | **Criado e executado**            |
| Frontend React/Vite                      | **Criado e executado**            |
| Endpoint `GET /api/health`               | **Implementado e testado**        |
| Comunicação frontend/backend             | **Implementada e testada**        |
| Scripts da raiz                          | **Configurados e utilizados**     |
| Build das aplicações                     | **Executado com sucesso**         |
| Commit inicial                           | **Criado**                        |
| Docker e Docker Compose                  | **Não configurados**              |
| PostgreSQL                               | **Não configurado**               |
| Prisma e migrations                      | **Não configurados**              |
| Entidades de domínio e regras de negócio | **Não implementadas nesta etapa** |
| Autenticação                             | **Não implementada**              |
| Deploy de produção                       | **Não configurado**               |

## 10. Boas práticas para a equipe

- Executar comandos do pnpm preferencialmente a partir da raiz do repositório.
- Versionar `package.json`, `pnpm-workspace.yaml` e `pnpm-lock.yaml`.
- Não versionar `node_modules/`, `dist/` ou segredos em `.env`.
- Manter frontend e backend separados por responsabilidade.
- Evitar adicionar bibliotecas ou serviços antes de haver necessidade concreta.
- Fazer commits pequenos e descritivos.
- Conferir a branch e o remoto antes de enviar alterações ao GitHub.
- Atualizar esta documentação quando a estrutura ou os comandos mudarem.

## 11. Comandos úteis de referência

```bash
# Na raiz do projeto
pnpm install            # Instala dependências do workspace
pnpm dev:api            # Inicia o backend
pnpm dev:web            # Inicia o frontend
pnpm build              # Compila os projetos com script de build
pnpm test               # Executa testes disponíveis
pnpm lint               # Executa linters disponíveis

git status              # Verifica mudanças locais
git branch --show-current # Mostra a branch atual
git remote -v           # Mostra o repositório remoto
```

## 12. Glossário rápido

**API:** interface pela qual o frontend solicita dados ao backend.  
**Backend:** parte da aplicação que recebe requisições e executa regras do servidor.  
**Build:** processo de transformar e preparar o código para distribuição/execução.  
**Controller:** componente do NestJS responsável por declarar rotas e receber requisições.  
**Endpoint:** endereço e método HTTP de uma funcionalidade da API.  
**Frontend:** parte visual da aplicação, executada no navegador.  
**Health check:** rota simples para verificar se um serviço responde.  
**Lockfile:** arquivo que registra a resolução das dependências instaladas.  
**Monorepo:** repositório único que abriga mais de um projeto.  
**ORM:** ferramenta que facilita a interação entre código e banco de dados; Prisma será avaliado/configurado depois.  
**Proxy:** intermediário que encaminha requisições a outro servidor.  
**Workspace:** conjunto de projetos reconhecidos e gerenciados pelo pnpm.  
**WSL:** recurso do Windows que permite utilizar distribuições Linux.

---

**Resumo final:** a equipe já dispõe de uma base funcional com React/Vite no frontend e NestJS no backend, ambos em um workspace pnpm. A comunicação HTTP foi demonstrada com sucesso e o build passou. A próxima fase é introduzir a persistência de dados com PostgreSQL, inicialmente por Docker Compose, e depois conectar o Prisma ao NestJS.
