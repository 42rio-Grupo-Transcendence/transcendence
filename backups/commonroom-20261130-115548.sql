--
-- PostgreSQL database dump
--

\restrict dPEc6hIMdTyHWMOwGb09I10TKOOaH5FKcodBB0M12uKXFEokHO9iIhflblO85vm

-- Dumped from database version 16.14
-- Dumped by pg_dump version 16.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public."Session" DROP CONSTRAINT IF EXISTS "Session_userId_fkey";
DROP INDEX IF EXISTS public."User_username_key";
DROP INDEX IF EXISTS public."User_email_key";
DROP INDEX IF EXISTS public."Session_userId_idx";
ALTER TABLE IF EXISTS ONLY public._prisma_migrations DROP CONSTRAINT IF EXISTS _prisma_migrations_pkey;
ALTER TABLE IF EXISTS ONLY public."User" DROP CONSTRAINT IF EXISTS "User_pkey";
ALTER TABLE IF EXISTS ONLY public."Session" DROP CONSTRAINT IF EXISTS "Session_pkey";
DROP TABLE IF EXISTS public._prisma_migrations;
DROP TABLE IF EXISTS public."User";
DROP TABLE IF EXISTS public."Session";
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Session; Type: TABLE; Schema: public; Owner: commonroom
--

CREATE TABLE public."Session" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "refreshTokenHash" text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Session" OWNER TO commonroom;

--
-- Name: User; Type: TABLE; Schema: public; Owner: commonroom
--

CREATE TABLE public."User" (
    id text NOT NULL,
    username text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."User" OWNER TO commonroom;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: commonroom
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO commonroom;

--
-- Data for Name: Session; Type: TABLE DATA; Schema: public; Owner: commonroom
--

COPY public."Session" (id, "userId", "refreshTokenHash", "expiresAt", "revokedAt", "createdAt") FROM stdin;
2a1ce897-a9f9-4463-9366-7c24b4195ba6	d8292d57-3364-49b4-aa95-7b6f9cc625d5	77baf72fa4376a6f901a833f98521ac27ba0768415d6f9c86994569219b32677	2026-12-07 14:51:46.448	\N	2026-11-30 14:51:46.449
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: commonroom
--

COPY public."User" (id, username, "createdAt", email, "passwordHash", "updatedAt") FROM stdin;
d8292d57-3364-49b4-aa95-7b6f9cc625d5	admin	2026-11-28 15:03:47.264	admin@commonroom.local	$argon2id$v=19$m=65536,p=4,t=3$iKbEJYd4rabax3zB2qZzMQ$Z+w+20MT/94NyToW0DI8p+9sUAU5z0HaUI5LDD2Np0E	2026-11-28 15:03:47.264
97ec5a34-6f64-4d61-a3fe-a6064a0277eb	demo	2026-11-28 15:03:47.286	demo@commonroom.local	$argon2id$v=19$m=65536,p=4,t=3$t21j1ObLzqZ2qMkXdRng9Q$fCGvjtaEYOins0c/83y3cktntu67k95O680Jpt6AH/g	2026-11-28 15:03:47.286
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: commonroom
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
2f96755c-2068-49bb-849c-4d2298fc4859	6753699c5f0066fd27b5cfc981b83060f57c7e4b46a907eb8ec462ea9be0764a	2026-11-28 15:03:17.338473+00	20261015005604_init	\N	\N	2026-11-28 15:03:17.334807+00	1
6302eeca-9c66-4d4c-8e9c-34499c56ed1d	05f1b3d8a2b644307934fa60dd09969044c3eb6c285097c6f712e52abfae5ecb	2026-11-28 15:03:17.340791+00	20261016023624_add_user_auth_fields	\N	\N	2026-11-28 15:03:17.338789+00	1
dd005861-8d56-4f4b-bd70-594bc4e8dd63	d8a09e3fe427d720e8fd074d9f9a002133afffcfe7810a823dd4372d6bd33586	2026-11-28 15:03:17.344188+00	20261016032545_add_sessions	\N	\N	2026-11-28 15:03:17.341068+00	1
\.


--
-- Name: Session Session_pkey; Type: CONSTRAINT; Schema: public; Owner: commonroom
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: commonroom
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: commonroom
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Session_userId_idx; Type: INDEX; Schema: public; Owner: commonroom
--

CREATE INDEX "Session_userId_idx" ON public."Session" USING btree ("userId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: commonroom
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: User_username_key; Type: INDEX; Schema: public; Owner: commonroom
--

CREATE UNIQUE INDEX "User_username_key" ON public."User" USING btree (username);


--
-- Name: Session Session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: commonroom
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict dPEc6hIMdTyHWMOwGb09I10TKOOaH5FKcodBB0M12uKXFEokHO9iIhflblO85vm

