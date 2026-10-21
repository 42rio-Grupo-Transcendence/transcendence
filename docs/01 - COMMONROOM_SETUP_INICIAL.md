# CommonRoom — Histórico de Configuração Inicial

**Data da execução:** 14/10/2026  
**Status:** Fundação do monorepo concluída e validada  
**Público-alvo:** Integrantes da equipe de desenvolvimento  
**Repositório:** [https://github.com/raqueljacques/CommonRoom](https://github.com/raqueljacques/CommonRoom)

---

## 1. Contexto e Resumo da Atividade

No dia **14/10/2026**, foi estruturada a base técnica inicial do CommonRoom como um **monorepo pnpm**. 

O objetivo principal desta etapa foi subir a estrutura básica do backend e do frontend, configurar os scripts centralizados e validar a comunicação local via HTTP/Proxy antes de adicionar o banco de dados e a conteinerização com Docker.

### O que foi entregue no dia 14/10:
- Monorepo **pnpm** configurado com workspaces (`apps/api`, `apps/web` e `packages/`).
- Backend em **NestJS** (`apps/api`) rodando localmente na porta `3000`.
- Frontend em **React + Vite + TypeScript** (`apps/web`) rodando localmente na porta `5173`.
- Proxy local do Vite redirecionando requisições `/api` para o NestJS.
- Rota de verificação (`GET /api/health`) criada na API e consumida com sucesso pelo frontend.
- Scripts unificados de desenvolvimento e build no `package.json` raiz.
- Commit inicial do monorepo realizado.

> **Nota:** Na data de 14/10, o PostgreSQL, o Prisma ORM e os arquivos do Docker Compose ainda **não** haviam sido integrados.

---

## 2. Detalhes do Ambiente de Origem

A preparação inicial foi realizada em ambiente **Ubuntu via WSL2** (Windows Subsystem for Linux).

| Ferramenta / Lib | Versão Utilizada | Observações de Configuração |
| :--- | :--- | :--- |
| **Node.js** | `v24.22.0` | Gerenciado via **nvm** |
| **pnpm** | `10.34.7` | Definido no `packageManager` da raiz |
| **npm** | `11.19.1` | Utilizado apenas para apoio pontual do Node.js |
| **NestJS CLI** | `@latest` | Scaffold executado via `pnpm dlx` com **CJS + Jest** |
| **Vite** | `@latest` | Template `react-ts` |

---

## 3. Passo a Passo da Configuração Executada

### 3.1. Estruturação do Monorepo pnpm

1. Inicialização do projeto e criação do arquivo `pnpm-workspace.yaml`:
   ```yaml
   packages:
     - 'apps/*'
     - 'packages/*'