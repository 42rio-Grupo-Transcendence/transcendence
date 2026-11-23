# CommonRoom — Frontend no Nginx (serviço público)

**Última atualização:** 22/11/2026  
**Objetivo:** Documentar o serviço `nginx` como ponto único de entrada HTTP: estáticos React + proxy `/api`.  
**Arquivos:** `infra/nginx/Dockerfile`, `infra/nginx/conf/nginx.conf`  
**Operação:** [`GUIA_DE_INICIALIZAÇÃO.md`](GUIA_DE_INICIALIZAÇÃO.md)

---

## 1. Papel na arquitetura

```text
Browser ──8080──► nginx
                    ├─ /        → /usr/share/nginx/html (dist do Vite)
                    └─ /api/*   → http://api:3000  (NestJS)
```

O código-fonte do frontend continua em `apps/web`. O **serviço Docker** chama-se `nginx` (não `web`). Não há Dockerfile em `apps/web`.

Objetivos:

1. Compilar a SPA (`tsc -b && vite build`).
2. Servir `dist/` sem Node em runtime.
3. Encaminhar `/api` para o container `api` (mesma origem no browser → sem CORS no fluxo Compose).

---

## 2. Dev local vs imagem Nginx

| Modo             | Como                                            | Entrada                       |
| ---------------- | ----------------------------------------------- | ----------------------------- |
| Desenvolvimento  | `pnpm dev:web` (+ API local ou Compose parcial) | Vite em `5173`, proxy do Vite |
| Integrado / demo | `make up`                                       | Nginx em `8080`               |

Script de build em `apps/web/package.json`: `"build": "tsc -b && vite build"`.

---

## 3. Dockerfile — `infra/nginx/Dockerfile`

Multi-stage estilo Inception:

### Stage `build` (Node 24)

- Context: raiz do monorepo
- Instala deps com lockfile
- Copia `apps/web` e roda `pnpm --filter web build`

### Stage final (Alpine 3.20)

- `apk add nginx`
- Copia `infra/nginx/conf/nginx.conf` → `/etc/nginx/http.d/default.conf`
- Copia `dist/` → `/usr/share/nginx/html`
- `CMD ["nginx", "-g", "daemon off;"]`

```bash
docker build -t commonroom-nginx:dev -f infra/nginx/Dockerfile .
```

> **`.dockerignore`:** não ignore `apps/web` (exceto `node_modules`/`dist` via padrões gerais). Se o context omitir `tsconfig.json` / `src`, o build quebra com `TS5083`.

---

## 4. Configuração — `infra/nginx/conf/nginx.conf`

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://api:3000;
        proxy_http_version 1.1;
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

| Diretiva                       | Função                                                            |
| ------------------------------ | ----------------------------------------------------------------- |
| `try_files ... /index.html`    | SPA: deep links não viram 404 no refresh                          |
| `proxy_pass http://api:3000`   | DNS Compose resolve o serviço `api`                               |
| Sem `/` no fim do `proxy_pass` | Preserva o path `/api/...` para o Nest (`setGlobalPrefix('api')`) |

**`docker run` isolado do Nginx:** com hostname `api` fixo na conf, o Nginx pode falhar no start (`host not found in upstream`) se o serviço `api` não existir na rede. No Compose isso não ocorre. Teste canônico: `make up` / `make test-nginx`.

---

## 5. Compose

Serviço `nginx` em `infra/docker-compose.yaml`:

- build `infra/nginx/Dockerfile`
- `ports: ['127.0.0.1:8080:80']`
- `depends_on: [api]`
- rede `commonroom`

API e Postgres **não** publicam porta no host neste desenho.

---

## 6. Same-origin e CORS

Com o browser em `http://localhost:8080` e `fetch('/api/...')`, a origem é a mesma. O Nest ainda usa `FRONTEND_ORIGIN` (em `infra/.env`, tipicamente `http://localhost:8080`) para cookies / `OriginGuard` no fluxo autenticado.

---

## 7. Validação

```bash
make up
make test-nginx
curl -I http://localhost:8080
curl -s http://localhost:8080/api/health
```

---

## 8. Troubleshooting

| Sintoma                                 | Causa comum                            | Ação                                                   |
| --------------------------------------- | -------------------------------------- | ------------------------------------------------------ |
| Build: `Cannot read file tsconfig.json` | `apps/web` ignorado no `.dockerignore` | Remover exclusão de `apps/web` no ignore da raiz       |
| `host not found in upstream "api"`      | Nginx sem serviço `api` na rede        | Usar Compose (`make up`), não só `docker run` do nginx |
| `502` em `/api`                         | API ainda migrando / fora              | `make logs` / logs do serviço `api`                    |
| 404 no F5 de rota React                 | `try_files` ausente                    | Conferir `infra/nginx/conf/nginx.conf`                 |
| Conf Nginx antiga                       | Cache de imagem                        | `make rebuild`                                         |

---

## Histórico deste documento

| Data              | Mudança                                                                     |
| ----------------- | --------------------------------------------------------------------------- |
| (versão anterior) | `apps/web/Dockerfile` + `FROM nginx:alpine` + serviço `web`                 |
| 22/11/2026        | Reescrito para `infra/nginx`, Alpine + `apk add nginx`, única porta pública |
