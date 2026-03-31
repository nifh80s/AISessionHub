# AGENTS.md

## Mission

Build a local-first Session Hub Web workspace that can inspect, manage, and control multiple AI sessions and their related workspaces from the browser.

## Non-Negotiable Constraints

- Sessions and workspaces stay decoupled.
- One session can reference multiple workspaces.
- Exactly one linked workspace may be the active workspace; the rest are context workspaces.
- The browser Web UI is the primary entry point.
- File browsing must return full file contents, not excerpts-only views.
- Realtime updates must be event-driven with SSE now and leave room for WebSocket later.
- Local-first deployment is a first-class requirement.
- Avoid premature multi-user auth, PR automation, deep Feishu coupling, or semantic search complexity.

## Recommended Architecture

- `pnpm` monorepo
- `apps/web`: Next.js App Router + Tailwind + TanStack Query + Zustand + Monaco
- `apps/api`: Fastify + SQLite-backed REST API + SSE stream
- `packages/db`: Prisma schema artifacts, native SQLite runtime helpers, seed helpers
- `packages/shared`: shared types, API contracts, event definitions

## Engineering Guardrails

- Prefer TDD for new behavior. Start with a failing test for meaningful application logic.
- Keep production code modular and responsibility-driven; do not collapse data access, filesystem access, and transport concerns into one file.
- UI state and domain state must remain separate.
- Preserve a clean boundary between session orchestration, workspace filesystem access, transcript handling, and realtime transport.
- Do not assume all workspaces are git repos.
- Support repo roots, plain directories, mono-repo slices, and virtual workspaces.

## MVP Definition

- Session list page
- Session detail page with left / center / right / bottom layout
- Workspace list page
- Workspace tree
- Full file viewer
- Transcript panel
- Context panel
- Command input
- REST API
- SQLite schema
- SSE realtime updates
- Multi-workspace support

## Working Agreement For AI Contributors

- Read this file before making architectural changes.
- Update shared contracts before wiring new API fields across web and api.
- Prefer small, composable services over large controller files.
- Add or update verification commands before claiming work is complete.
- If a tradeoff is needed, favor correctness of the core session/workspace model over breadth of optional features.
