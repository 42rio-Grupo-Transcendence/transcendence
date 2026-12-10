FROM node:24-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/contracts ./packages/contracts

RUN pnpm install --frozen-lockfile

COPY apps/api ./apps/api

RUN DATABASE_URL="postgresql://build:build@localhost:5432/commonroom" \
    pnpm --filter api exec prisma generate

RUN pnpm --filter api build

WORKDIR /app/apps/api

EXPOSE 3000

CMD ["sh", "-c", "pnpm exec prisma migrate deploy && exec node dist/main.js"]