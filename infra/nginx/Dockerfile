# ----- stage 1: build do React -----
  FROM node:24-bookworm-slim AS build

  WORKDIR /app
  RUN corepack enable
  
  COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
  COPY apps/api/package.json ./apps/api/
  COPY apps/web/package.json ./apps/web/
  COPY packages/contracts ./packages/contracts
  
  RUN pnpm install --frozen-lockfile
  
  COPY apps/web ./apps/web
  
  RUN pnpm --filter web build
  
  # ----- stage 2: nginx (estilo Inception) -----
  FROM alpine:3.20
  
  RUN apk update && apk add --no-cache nginx \
      && mkdir -p /usr/share/nginx/html /run/nginx
  
  # conf do site
  COPY infra/nginx/conf/nginx.conf /etc/nginx/http.d/default.conf
  
  # estáticos gerados no stage build
  COPY --from=build /app/apps/web/dist /usr/share/nginx/html
  
  EXPOSE 80
  
  CMD ["nginx", "-g", "daemon off;"]