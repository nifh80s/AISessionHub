# Session Hub MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first Session Hub monorepo with a usable browser UI, Fastify API, SQLite persistence, full file browsing, transcript/context viewing, command input, and SSE realtime updates.

**Architecture:** A `pnpm` monorepo separates the Next.js web app, Fastify API, Prisma database package, and shared contracts. The API owns persistence, filesystem access, diff/search logic, and SSE fanout. The web app owns layout, query orchestration, and realtime UI state.

**Tech Stack:** TypeScript, pnpm workspaces, Next.js 15, Tailwind CSS, TanStack Query, Zustand, Fastify, Prisma, SQLite, Vitest, chokidar, ripgrep, Monaco.

---

## File Structure

- Create: `apps/api/*`
- Create: `apps/web/*`
- Create: `packages/db/*`
- Create: `packages/shared/*`
- Create: `AGENTS.md`
- Create: `docs/superpowers/specs/2026-03-31-session-hub-design.md`
- Create: `docs/superpowers/plans/2026-03-31-session-hub-mvp.md`

### Task 1: Monorepo And Tooling

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `apps/api/package.json`
- Create: `apps/web/package.json`
- Create: `packages/db/package.json`
- Create: `packages/shared/package.json`

- [ ] Step 1: Define workspace root configuration with scripts for dev, build, test, lint, db generation, and seed.
- [ ] Step 2: Install root, app, and package dependencies with `pnpm install`.
- [ ] Step 3: Verify package graph with `pnpm -r exec node -e "console.log(process.cwd())"`.

### Task 2: Database Schema And Seed

**Files:**
- Create: `packages/db/prisma/schema.prisma`
- Create: `packages/db/prisma/seed.ts`
- Create: `packages/db/src/client.ts`
- Create: `packages/db/src/index.ts`
- Test: `packages/db/src/__tests__/seed.test.ts`

- [ ] Step 1: Write failing tests covering session/workspace seed shape and multi-workspace linkage expectations.
- [ ] Step 2: Run `pnpm --filter @session-hub/db test` and confirm the new tests fail for missing schema/client code.
- [ ] Step 3: Implement Prisma schema for users, sessions, workspaces, session_workspaces, messages, contexts, files, events, and commands.
- [ ] Step 4: Implement seed data that creates one session linked to multiple workspaces.
- [ ] Step 5: Run `pnpm --filter @session-hub/db prisma:generate`, `pnpm --filter @session-hub/db prisma:migrate`, and `pnpm --filter @session-hub/db test`.

### Task 3: Shared Contracts

**Files:**
- Create: `packages/shared/src/contracts.ts`
- Create: `packages/shared/src/events.ts`
- Create: `packages/shared/src/index.ts`
- Test: `packages/shared/src/__tests__/contracts.test.ts`

- [ ] Step 1: Write failing tests for response envelopes, session detail shape, workspace tree nodes, and stream event parsing.
- [ ] Step 2: Run `pnpm --filter @session-hub/shared test` and confirm failure.
- [ ] Step 3: Implement Zod schemas and shared types.
- [ ] Step 4: Re-run `pnpm --filter @session-hub/shared test`.

### Task 4: API Core

**Files:**
- Create: `apps/api/src/app.ts`
- Create: `apps/api/src/server.ts`
- Create: `apps/api/src/plugins/*`
- Create: `apps/api/src/modules/sessions/*`
- Create: `apps/api/src/modules/workspaces/*`
- Create: `apps/api/src/modules/messages/*`
- Create: `apps/api/src/modules/context/*`
- Create: `apps/api/src/modules/commands/*`
- Create: `apps/api/src/modules/stream/*`
- Create: `apps/api/src/modules/search/*`
- Test: `apps/api/src/__tests__/*.test.ts`

- [ ] Step 1: Write failing Fastify inject tests for the required REST API endpoints and SSE handshake.
- [ ] Step 2: Run `pnpm --filter @session-hub/api test` and confirm failure.
- [ ] Step 3: Implement domain services, route registration, safe path resolution, tree/file/diff/search logic, event persistence, and SSE broadcast.
- [ ] Step 4: Re-run `pnpm --filter @session-hub/api test`.

### Task 5: Web App Shell

**Files:**
- Create: `apps/web/app/*`
- Create: `apps/web/components/*`
- Create: `apps/web/lib/*`
- Create: `apps/web/store/*`
- Test: `apps/web/__tests__/*.test.tsx`

- [ ] Step 1: Write failing UI tests for session list rendering, session detail layout, workspace switching, and command submission behavior.
- [ ] Step 2: Run `pnpm --filter @session-hub/web test` and confirm failure.
- [ ] Step 3: Implement app layout, data fetching, SSE subscription, workspace tree, file viewer, transcript panel, context panel, and command input.
- [ ] Step 4: Re-run `pnpm --filter @session-hub/web test`.

### Task 6: Verification And Docs

**Files:**
- Create or modify: `README.md`

- [ ] Step 1: Add run instructions for local development and demo seed data.
- [ ] Step 2: Run `pnpm test`.
- [ ] Step 3: Run `pnpm --filter @session-hub/api build`.
- [ ] Step 4: Run `pnpm --filter @session-hub/web build`.
- [ ] Step 5: Run `pnpm --filter @session-hub/db prisma:generate`.
