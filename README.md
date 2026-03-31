# Session Hub

Session Hub is a local-first Web workbench for browsing, managing, and controlling AI sessions and their linked workspaces.

## Packages

- `apps/web`: Next.js 15 frontend
- `apps/api`: Fastify REST API + SSE stream
- `packages/db`: SQLite runtime helpers + `schema.prisma` reference
- `packages/shared`: shared Zod contracts and event types

## What The MVP Supports

- session list
- session detail workbench
- multi-workspace linkage
- workspace tree browsing
- full file viewing
- transcript panel
- context panel
- command input
- SSE realtime updates
- local filesystem search

## Quick Start

```bash
pnpm install
pnpm db:seed
pnpm dev
```

Open:

- Web UI: `http://127.0.0.1:3000`
- API: `http://127.0.0.1:3001`

## Useful Commands

```bash
pnpm test
pnpm --filter @session-hub/api build
pnpm --filter @session-hub/web build
pnpm --filter @session-hub/db db:init
```

## Environment Variables

- `NEXT_PUBLIC_API_BASE_URL`
  Override the browser-side API base URL.

- `SESSION_HUB_API_URL`
  Override the server-side API base URL for Next.js runtime fetches.

- `SESSION_HUB_DB_PATH`
  Override the SQLite database file path.

## Demo Seed

The seed script creates:

- one demo session: `sess_demo`
- one active workspace: `ws_spec`
- one context workspace: `ws_root`
- transcript, context, command, and event records

The active workspace points at `mon_mar_30_2026_session_control_in_feishu_for_ai`, so the workbench opens with real reference files immediately.
