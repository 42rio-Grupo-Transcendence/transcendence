# CommonRoom — Migrations do Prisma na inicialização do Docker

> **Objetivo:** explicar como o CommonRoom prepara automaticamente a estrutura do PostgreSQL antes de iniciar a API NestJS e como validamos esse comportamento usando um banco temporário.

## 1. Contexto

O CommonRoom utiliza:

- **NestJS** na API (`apps/api`);
- **Prisma 6.19.3** para acesso ao banco e gerenciamento de migrations;
- **PostgreSQL 17** como banco de dados;
- **Docker Compose** para executar os serviços `web`, `api` e `db`;
- **Nginx** no serviço `web` para entregar o React e encaminhar `/api` à API.

O banco principal persiste seus dados no volume Docker `commonroom_postgres_data`. Esse volume **não deve ser apagado para testar migrations**.

Antes desta melhoria, o NestJS iniciava diretamente. Em uma instalação nova, o PostgreSQL poderia estar saudável, mas sem as tabelas exigidas pela aplicação. O resultado seria uma API em execução que falharia ao consultar o banco.

## 2. O que são migrations?

Uma _migration_ é uma alteração versionada na estrutura do banco de dados: por exemplo, criar tabelas, adicionar colunas ou índices. O Prisma mantém os arquivos SQL das migrations no repositório e registra no próprio banco quais já foram aplicadas, por meio da tabela `_prisma_migrations`.

No estado validado deste projeto, encontramos:

```text
apps/api/prisma/migrations/
├── 20261015005604_init/
│   └── migration.sql
└── migration_lock.toml
```

A migration `20261015005604_init` é a migration inicial. Seu SQL é a fonte exata das estruturas criadas; não é necessário escrever manualmente um `CREATE TABLE` na inicialização do container.

### Comandos do Prisma e suas responsabilidades

| Comando                 | Uso                                                                              |
| ----------------------- | -------------------------------------------------------------------------------- |
| `prisma migrate dev`    | Fluxo de desenvolvimento: cria/aplica migrations ao alterar o schema.            |
| `prisma migrate deploy` | Aplica **migrations já existentes** em um banco-alvo; não cria novas migrations. |
| `prisma generate`       | Gera o Prisma Client utilizado pelo código NestJS.                               |

**Importante:** `migrate deploy` não substitui `prisma generate`. No CommonRoom, o Client é gerado durante a construção da imagem e as migrations são aplicadas quando o container inicia.

## 3. Por que executar migrations antes do NestJS?

O fluxo desejado é:

```text
Docker Compose
    │
    ▼
PostgreSQL inicia e passa no healthcheck
    │
    ▼
Container da API inicia
    │
    ▼
Prisma migrate deploy
    ├── sucesso → NestJS inicia
    └── falha   → NestJS não inicia
```

Dessa forma, a aplicação não começa a atender requisições com uma atualização de schema pendente que falhou. O Prisma reconhece migrations já aplicadas e não as executa novamente a cada reinicialização.

Isso **não garante** que qualquer alteração de schema seja compatível com qualquer versão da aplicação: migrations destrutivas e mudanças incompatíveis continuam exigindo planejamento e backup.

## 4. Configuração do Prisma

Arquivo: `apps/api/prisma.config.ts`

```ts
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

- `schema` aponta para a definição dos modelos do Prisma.
- `migrations.path` indica a pasta com as migrations SQL.
- `datasource.url` lê a variável `DATABASE_URL`, permitindo escolher o banco em cada ambiente sem modificar o código.

No Compose, a API usa o hostname interno `db` para acessar o PostgreSQL principal. No teste isolado, substituímos `DATABASE_URL` para apontar ao hostname `commonroom-db-test`.

## 5. Alteração realizada no Dockerfile da API

Arquivo: `apps/api/Dockerfile`

A instrução anterior era:

```dockerfile
CMD ["node", "dist/main.js"]
```

Ela foi substituída por:

```dockerfile
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node dist/main.js"]
```

### Entendendo cada parte

- **`sh -c`**: executa uma sequência de comandos pelo shell.
- **`pnpm exec prisma migrate deploy`**: aplica as migrations pendentes no banco apontado por `DATABASE_URL`.
- **`&&`**: só executa o comando seguinte se a migration terminar com código de saída de sucesso.
- **`exec node dist/main.js`**: inicia o NestJS substituindo o shell pelo processo Node, facilitando o recebimento de sinais de encerramento.

O Dockerfile já instala as dependências, copia `apps/api` e executa `prisma generate` e o build do NestJS. É necessário manter `prisma/migrations`, `prisma.config.ts` e o executável do Prisma disponíveis na imagem para que `migrate deploy` funcione.

**Decisão arquitetural:** executar as migrations no início da própria API evita um serviço adicional no Compose. É uma solução simples e apropriada ao ambiente atual do CommonRoom, com uma instância da API. Para múltiplas réplicas ou implantações mais complexas, a estratégia de migrations deve ser reavaliada.

## 6. Dependência do PostgreSQL no Compose

O serviço `api` deve aguardar o healthcheck do serviço `db`:

```yaml
api:
  depends_on:
    db:
      condition: service_healthy
```

O healthcheck confirma que o PostgreSQL está aceitando conexões; **não confirma que o schema já foi criado**. Essa segunda responsabilidade pertence ao `prisma migrate deploy`.

O Compose injeta `DATABASE_URL` na API usando o hostname interno `db:5432`. Como a porta da API deixou de ser publicada no computador, a aplicação é acessada normalmente pelo Nginx em `http://localhost:8080/api/...`.

## 7. Validação no banco principal (já existente)

Após a alteração do `CMD`, reconstruímos a API:

```bash
docker compose up -d --build api
```

Conferimos os logs:

```bash
docker compose logs --tail=60 api
```

Como o banco principal já tinha recebido a migration, o resultado esperado era não haver migrations pendentes, seguido da inicialização do NestJS.

Teste funcional:

```bash
curl http://localhost:8080/api/health
```

Resposta esperada:

```json
{ "status": "ok", "service": "commonroom-api" }
```

## 8. Validação em um banco PostgreSQL vazio e isolado

Testar apenas no banco principal não prova que uma instalação nova funcionará. Por isso, criamos um segundo PostgreSQL, temporário, conectado à rede do Compose, sem usar o volume persistente principal.

### 8.1 Criar o PostgreSQL de teste

```bash
docker run -d \
  --name commonroom-db-test \
  --network commonroom_default \
  -e POSTGRES_USER=commonroom \
  -e POSTGRES_PASSWORD=teste_local_123 \
  -e POSTGRES_DB=commonroom \
  postgres:17
```

A rede `commonroom_default` corresponde ao projeto Compose atual; confirme seu nome se a configuração mudar. A senha mostrada é **exclusivamente de teste**, não uma credencial real.

Esse comando não publica portas no host e não monta o volume `commonroom_postgres_data`.

Aguardar a disponibilidade:

```bash
docker exec commonroom-db-test \
  pg_isready -U commonroom -d commonroom
```

Resultado esperado: `accepting connections`.

### 8.2 Executar a imagem da API contra o banco de teste

```bash
docker run --rm \
  --name commonroom-api-test \
  --network commonroom_default \
  -e DATABASE_URL="postgresql://commonroom:teste_local_123@commonroom-db-test:5432/commonroom" \
  commonroom-api:dev
```

**Por que isso é seguro para o banco principal?** A URL aponta explicitamente para `commonroom-db-test`, e não para `db`. O Prisma aplica as migrations no banco indicado pela URL.

O `docker run` permanece em primeiro plano após a inicialização do NestJS. Use `Ctrl+C` para encerrá-lo quando terminar a inspeção; `--rm` remove o container de teste da API.

### 8.3 Resultado observado

O teste realizado produziu os seguintes trechos de log:

```text
Datasource "db": PostgreSQL database "commonroom", schema "public" at "commonroom-db-test:5432"

1 migration found in prisma/migrations

Applying migration `20261015005604_init`

The following migration(s) have been applied:

migrations/
  └─ 20261015005604_init/
    └─ migration.sql

All migrations have been successfully applied.
```

Em seguida, o NestJS registrou:

```text
[NestApplication] Nest application successfully started
```

**Conclusão verificada:** a imagem da API conseguiu aplicar a migration inicial em um PostgreSQL vazio e iniciar o NestJS na sequência.

O log também mostrou um aviso de atualização do Prisma 6.19.3 para uma versão principal mais recente. Esse aviso não indica falha e não exige atualização imediata; uma atualização de versão principal deve ser avaliada separadamente.

### 8.4 Conferir as tabelas

Com o PostgreSQL de teste ainda ativo:

```bash
docker exec commonroom-db-test \
  psql -U commonroom -d commonroom -c '\dt'
```

Esperamos encontrar, entre outras estruturas, `User` e `_prisma_migrations`. **Esse comando é uma verificação adicional recomendada; os logs apresentados já confirmaram a aplicação bem-sucedida da migration.**

### 8.5 Limpeza segura do teste

Depois de encerrar `commonroom-api-test`:

```bash
docker rm -f -v commonroom-db-test
```

O comando remove somente o container de teste do PostgreSQL e os volumes anônimos associados a ele. **Não** remove o volume nomeado `commonroom_postgres_data`.

Verifique que o ambiente principal continua disponível:

```bash
docker compose ps
curl http://localhost:8080/api/health
```

> **Não execute `docker compose down -v` para esse teste.** A opção `-v` pode remover volumes persistentes gerenciados pelo Compose, incluindo os dados locais do banco principal.

## 9. Como um integrante novo inicia o projeto

Pressupondo Docker, Docker Compose e o repositório disponíveis:

1. Criar o `.env` da raiz a partir de `.env.example` e definir `POSTGRES_PASSWORD`.
2. Criar `apps/api/.env` a partir de `apps/api/.env.example`, ajustando a senha para a mesma utilizada no PostgreSQL quando for executar o Prisma fora do Docker.
3. Iniciar os serviços:

   ```bash
   docker compose up -d --build
   ```

4. Conferir a inicialização:

   ```bash
   docker compose ps
   docker compose logs --tail=60 api
   curl http://localhost:8080/api/health
   ```

O PostgreSQL inicializa, o Compose aguarda o healthcheck, a API aplica as migrations pendentes e inicia o NestJS. O Nginx disponibiliza o frontend e encaminha `/api`.

**Atenção:** o comando de inicialização prepara o schema, mas não insere dados de exemplo automaticamente; isso exigiria um processo de _seed_ separado, se necessário no futuro.

## 10. Problemas comuns e diagnóstico

| Sintoma                         | O que verificar                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `P1000` / erro de autenticação  | Usuário, senha e host em `DATABASE_URL`; credenciais efetivas do banco.                                      |
| `P1001` / não conecta           | PostgreSQL iniciado, rede Docker, hostname (`db` ou `commonroom-db-test`) e porta `5432`.                    |
| Migration não encontrada        | Se `apps/api/prisma/migrations` foi copiada para a imagem e se o caminho no `prisma.config.ts` está correto. |
| API não inicia após migration   | Consultar `docker compose logs api`; o operador `&&` impede a inicialização quando a migration falha.        |
| `localhost:3001` recusa conexão | Comportamento esperado: a porta da API não está publicada; acessar via `localhost:8080/api/...`.             |
| Banco novo sem dados            | Migrations criam/alteram estrutura; não substituem seeds ou importação de dados.                             |

### Observação sobre senhas na URL

O Compose monta a `DATABASE_URL` a partir de `POSTGRES_PASSWORD`. Senhas com caracteres especiais reservados em URLs (por exemplo, `@`, `/`, `#`) podem exigir _percent-encoding_. Para evitar erros no ambiente local, use uma senha compatível com esse formato ou ajuste a forma de configuração antes de um deploy real.

## 11. Limites da solução e próximos cuidados

- **Backups:** migrations não são substitutas de backup. Antes de mudanças destrutivas, planejar backup e recuperação.
- **Compatibilidade:** revisar migrations que renomeiam/removem colunas, especialmente se houver versões diferentes da aplicação em execução.
- **Segredos:** manter `.env` fora do Git e versionar somente `.env.example` sem credenciais reais.
- **Escalabilidade:** a execução das migrations no startup é adequada à simplicidade atual; múltiplas instâncias podem exigir um processo controlado de migração antes do deploy.
- **Validação de ambiente novo:** o teste isolado confirmou a migration inicial; repetir o teste após alterações relevantes no schema.

## 12. Arquivos relacionados

```text
compose.yaml
.env.example
apps/api/.env.example
apps/api/Dockerfile
apps/api/prisma.config.ts
apps/api/prisma/schema.prisma
apps/api/prisma/migrations/
apps/web/nginx.conf
```

**Resumo:** o CommonRoom agora utiliza migrations versionadas do Prisma para preparar automaticamente o PostgreSQL antes de iniciar o NestJS. A abordagem foi validada tanto com o banco principal existente quanto com um PostgreSQL temporário vazio, sem precisar apagar os dados do projeto.
