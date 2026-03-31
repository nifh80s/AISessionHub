# Session Hub Design

> User instruction delegated final architectural choice to the recommended path on 2026-03-31, so this design is treated as approved unless later revised.

## Problem Statement

Session Hub needs to provide a browser-first workspace for viewing, managing, and controlling multiple AI sessions and their associated code workspaces without requiring Feishu or an editor plugin. The MVP must support complete file viewing, transcript viewing, current context inspection, diff access, command sending, multi-workspace session linkage, and event-driven live updates.

## Approaches Considered

### Approach A: `pnpm` monorepo with separate `web`, `api`, `db`, and `shared` packages

- Pros: clean separation between UI, API, persistence, and shared contracts; easiest path to future remote deployment; keeps SSE transport and filesystem logic out of the Next.js runtime.
- Cons: more setup than a single app.

### Approach B: single Next.js application with Route Handlers

- Pros: fastest initial scaffold, fewer packages.
- Cons: blurs API/runtime boundaries; awkward for long-lived filesystem watchers and future adapter expansion.

### Approach C: desktop-first shell with embedded browser

- Pros: strong local-first packaging story.
- Cons: unnecessary complexity for MVP, distracts from the required Web-first entry point.

## Recommended Approach

Choose Approach A.

The MVP will use:

- `apps/web`: Next.js 15 App Router for the browser entry
- `apps/api`: Fastify for REST + SSE + local filesystem access
- `packages/db`: Prisma schema artifacts + native SQLite runtime
- `packages/shared`: shared Zod-backed contracts and event names

This keeps session/workspace decoupling explicit and gives a clean place for future adapters, search, and WebSocket support.

## Product Architecture

### Sessions

- Persist session metadata, current task, focus summary, progress, and activity timestamps.
- Link to workspaces through `session_workspaces`.
- Track transcript separately through `messages`.
- Track current focus separately through `contexts`.
- Accept commands through `commands` plus corresponding `events`.

### Workspaces

- Support `repo`, `directory`, `mono_slice`, and `virtual`.
- Persist identity and metadata in the database.
- Read tree, files, diff, and search directly from the local filesystem.
- Register chokidar watchers for non-virtual local paths to produce `workspace.tree_updated` and `file.updated`.

### Realtime Flow

- Domain writes produce persistent `events` rows.
- `StreamService` fans new events out over SSE.
- Web app subscribes once, updates a small realtime store, and invalidates targeted TanStack Query caches.

## Page Structure

### Home

- Lightweight overview of recent sessions, active workspaces, and live event pulse.

### Sessions Page

- Searchable list of sessions with status, source, progress, and last activity.

### Session Detail Page

- Left: workspace switcher and roles
- Center: workspace tree and file viewer
- Right: transcript, context, and quick actions
- Bottom: command input dock

### Workspaces Page

- List view of workspaces with type, path, status, and linked sessions.

## Data Model

Required tables:

- `users`
- `sessions`
- `workspaces`
- `session_workspaces`
- `messages`
- `contexts`
- `files`
- `events`

Helpful extension for MVP command handling:

- `commands`

Rationale: command lifecycle needs durable status transitions for `command.sent`, `command.acknowledged`, and `command.completed`.

## API Design

All API responses will use:

```json
{
  "ok": true,
  "data": {},
  "error": null
}
```

Key design choices:

- Session detail response includes linked workspaces and active workspace metadata.
- File endpoint returns the full file content, language, path, size, and last modified timestamp.
- Diff endpoint uses git diff when possible, then falls back to snapshot-vs-live diff.
- Search endpoint uses ripgrep with a filesystem fallback.
- Stream endpoint emits named SSE events plus heartbeat comments.

## Filesystem Strategy

- Workspace roots are normalized to absolute paths.
- Tree reads are lazy and recursive with depth and hidden-file controls.
- Full file reads are UTF-8 first; binary files report metadata plus non-text detection.
- Cached `files` rows store metadata and last indexed contents for fallback diffing.
- Watchers only attach to local workspace types with real roots.

## Implementation Note

The repository keeps `schema.prisma` as the relational contract and migration reference, while the current MVP runtime uses Node's native `node:sqlite` driver for local execution. This preserves a clear schema artifact without blocking the local-first workflow on client generation.

## Error Handling

- Invalid workspace roots return structured 4xx errors.
- Missing files return 404 with normalized path details.
- SSE clients receive heartbeat comments to keep connections alive.
- Filesystem or search failures emit `workspace.updated` or `file.updated` events only when a meaningful state change exists.

## Testing Strategy

- Backend: Vitest + Fastify inject tests for sessions, workspaces, messages, context, and commands.
- Filesystem logic: unit tests around tree building, safe path resolution, diff fallback, and ripgrep parsing.
- Frontend: React Testing Library tests for Session detail shell, workspace switching, transcript rendering, and command input behavior.

## Delivery Phases

1. Monorepo scaffold, shared tooling, Prisma schema, and demo seed data
2. Fastify REST APIs for sessions, workspaces, files, messages, context, commands, and stream
3. Next.js pages and components for sessions, workspaces, session detail layout, and file viewer
4. SSE integration, watcher-driven updates, search, and diff
5. Verification, polish, and usage docs
