# Arquitetura macro e stack do CommonRoom

Documento para consolidação no [Epic EA — Definição de Arquitetura e Stack](https://github.com/42rio-Grupo-Transcendence/transcendence/issues/1).

## Arquitetura macro

O CommonRoom adota o monólito modular proposto no PRD (Product Requirements Document, ou documento de requisitos do produto). O backend é uma única aplicação NestJS, organizada em módulos por responsabilidade, como usuários e autenticação. A persistência é centralizada em PostgreSQL e acessada pelo backend via Prisma.

O frontend é uma SPA (Single-Page Application, ou aplicação de página única) construída com React. O navegador carrega a aplicação uma vez e o React atualiza as telas conforme a navegação, sem recarregar a página inteira. No ambiente Docker Compose, o Nginx serve os arquivos estáticos do frontend e encaminha `/api/` para o NestJS. O Compose publica apenas a porta local do Nginx. A API e o PostgreSQL se comunicam pela rede interna. [Docker Compose](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/infra/docker-compose.yaml) · [Configuração do Nginx](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/infra/nginx/conf/nginx.conf)

Com o prazo curto do projeto da 42, manter frontend, backend e infraestrutura no mesmo repositório facilita coordenar mudanças e revisar o código. O Docker Compose permite ao grupo subir a aplicação completa com um único comando para testar e demonstrar o projeto. No backend, manter os módulos em uma única aplicação reduz o trabalho de configurar e integrar serviços separados e permite usar transações no mesmo banco. Em troca, os módulos compartilham os recursos do processo, são implantados juntos e escalam como uma única aplicação. A separação de responsabilidades depende das interfaces e dependências entre os módulos.

### Fluxo da arquitetura

```mermaid
flowchart LR
    Cliente["Navegador<br/>SPA React"]
    subgraph Compose["Ambiente Docker Compose"]
        Nginx["Nginx<br/>Arquivos estáticos e proxy reverso"]
        subgraph Backend["Backend NestJS · Monólito modular"]
            API["API REST<br/>Adaptador Express"]
            Socket["Gateway Socket.IO<br/>Previsto"]
            Modulos["Módulos de negócio<br/>Usuários, autenticação e demais domínios"]
            Prisma["Prisma<br/>Acesso ao banco"]
            API <-->|"Consultas e operações"| Modulos
            Socket <-.->|"Eventos em tempo real"| Modulos
            Modulos <-->|"Leitura e gravação"| Prisma
        end
        Banco[("PostgreSQL")]
        Nginx <-->|"REST · /api"| API
        Nginx <-.->|"Socket.IO · WebSocket preferencial"| Socket
        Prisma <-->|"Consultas e transações"| Banco
    end
    Cliente -->|"1. Abre a aplicação"| Nginx
    Nginx -->|"2. Entrega HTML, CSS e JavaScript"| Cliente
    Cliente <-->|"3. Requisições e respostas JSON · /api"| Nginx
    Cliente <-.->|"Eventos em tempo real · previsto"| Nginx
```

As setas contínuas mostram o carregamento da SPA e o fluxo de requisição e resposta. As setas pontilhadas mostram o canal de tempo real previsto. No desenvolvimento com Vite, o proxy de `/api` encaminha as chamadas ao NestJS.

## Stack principal

| Camada       | Escolha                                     | Justificativa e trade-off                                                                                                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linguagem    | TypeScript no frontend e no backend         | Usar TypeScript no navegador e no backend com Node.js reduz a curva de aprendizado. O grupo reutiliza os conhecimentos da linguagem e do ecossistema JavaScript nos dois lados. A checagem estática ajuda a identificar erros durante o desenvolvimento, e a API valida os dados recebidos em execução.                                         |
| Frontend     | React com Vite                              | React organiza a interface em componentes. Vite é a ferramenta que executa o servidor de desenvolvimento e gera os arquivos estáticos da SPA para publicação. A organização das telas e da navegação fica a cargo da aplicação.                                                                                                                 |
| Backend      | NestJS sobre Node.js, com adaptador Express | Node.js executa o JavaScript compilado do TypeScript no servidor. Express é o framework HTTP que o NestJS usa para encaminhar requisições às rotas da aplicação. A estrutura de módulos, controllers e providers do NestJS separa as responsabilidades do backend. O framework exige seguir as convenções de módulos e injeção de dependências. |
| Persistência | PostgreSQL com Prisma                       | O banco relacional oferece integridade e transações. Prisma é o ORM que mapeia os modelos da aplicação para o banco, gera um cliente TypeScript para consultas tipadas e gerencia as migrações. Seu uso exige manter o schema e as migrações sincronizados.                                                                                     |

[Frontend](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/apps/web/package.json) · [Backend](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/apps/api/package.json) · [Schema Prisma](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/apps/api/prisma/schema.prisma)

## Comunicação síncrona

A comunicação síncrona usa uma API REST sobre HTTP com JSON sob o prefixo `/api`. A SPA chama caminhos relativos via `fetch` e encaminha os cookies de sessão. O Nginx recebe as chamadas na mesma origem do frontend no Compose, e o Vite faz o proxy de `/api` em desenvolvimento. O NestJS valida as entradas e devolve a resposta HTTP da operação.

O modelo requisição–resposta atende às consultas e alterações que o usuário inicia, com retorno explícito de sucesso ou erro. Atualizações espontâneas do servidor precisam de um canal de eventos. [Cliente HTTP](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/apps/web/src/lib/api.ts) · [Configuração do Vite](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/apps/web/vite.config.ts) · [Bootstrap da API](https://github.com/42rio-Grupo-Transcendence/transcendence/blob/feat/infra/apps/api/src/main.ts)

## Comunicação em tempo real

A estratégia prevista é usar Socket.IO no mesmo backend NestJS, com WebSocket como transporte preferencial. O navegador se conectará pela mesma origem do frontend, por meio do Nginx. O canal bidirecional atenderá ao chat, à presença, às atualizações de enquetes e às notificações. O backend validará a sessão na conexão e as permissões de acesso aos eventos de cada clube. Após uma reconexão, a SPA poderá consultar pela API os dados persistidos no PostgreSQL.

Socket.IO oferece reconexão automática e salas para distribuir eventos por clube. A contrapartida é uma dependência adicional em ambos os lados e a necessidade de manter conexões abertas. Com múltiplas instâncias da API, a distribuição dos eventos entre elas exige coordenação adicional.
