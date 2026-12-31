# Catálogo unificado de mídias — CommonRoom

> **Escopo:** API da task E2-F01 (`Media`, `MediaMetadata`, seed e detalhe)
> **Status:** API da F01 implementada; página React fica na E2-F02
> **Última revisão:** 30 de dezembro de 2026

## 1. Objetivo

A F01 representa livro, filme, série e anime num único modelo `Media`.
Metadados específicos ficam em `MediaMetadata`.
O fluxo demonstrável desta task é a API.

Fora deste documento: página da obra (F02), busca (F03), importação externa (F04), ciclos (E3).

## 2. Modelo persistido

Schema: `apps/api/prisma/schema.prisma`
Migrations: `add_media`, `add_media_metadata`, `media_progress_checks`

`Media`: type, title, originalTitle, synopsis, coverUrl, releaseYear, progressUnit, totalUnits, externalSource, externalId, syncedAt.

`MediaMetadata`: 1 para 1 com `Media`, `genres`, `creators`, `attributes`. `ON DELETE CASCADE`.

CHECKs: `totalUnits > 0`; `PERCENT` exige total 100; unidade compatível com o tipo.

## 3. Seed

`make seed` grava Duna, A Viagem de Chihiro, Breaking Bad e Cowboy Bebop, com UUID fixo e origem `LOCAL`. Rodar de novo não duplica.

## 4. Endpoint

Prefixo `/api`. Exige cookie de sessão.

| Método | Rota | Sucesso |
| GET | `/api/media/:id` | `200` + `MediaDetail` |

Campo ausente sai `null` ou lista vazia. `sequenceValid` indica se série/anime têm sequência usável.

Sem sessão: `401`. UUID inválido: `400`. Id inexistente: `404`.

## 5. Testes

Arquivo: `apps/api/test/media.db.e2e-spec.ts`

O e2e cria as próprias obras; não depende do seed.

```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api test:e2e -- --runInBand media.db.e2e-spec.ts