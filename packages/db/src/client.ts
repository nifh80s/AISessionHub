import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { buildDemoSeedData } from "../prisma/seed-data";
import { schemaSql } from "./schema";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../../..");
const defaultDatabasePath = path.join(repoRoot, "packages", "db", "data", "session-hub.sqlite");

type GlobalDatabase = {
  db: DatabaseSync | undefined;
  dbPath: string | undefined;
};

const globalDatabase = globalThis as unknown as GlobalDatabase;

const serializeJson = (value: unknown) => JSON.stringify(value ?? {});

const isoNow = () => new Date().toISOString();

const ensureDirectory = (databasePath: string) => {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
};

const resetSql = `
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS commands;
DROP TABLE IF EXISTS contexts;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS session_workspaces;
DROP TABLE IF EXISTS files;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS workspaces;
DROP TABLE IF EXISTS users;
`;

const insertSeedData = (database: DatabaseSync) => {
  const seed = buildDemoSeedData(repoRoot);

  database.exec(`
    DELETE FROM events;
    DELETE FROM commands;
    DELETE FROM contexts;
    DELETE FROM messages;
    DELETE FROM session_workspaces;
    DELETE FROM files;
    DELETE FROM sessions;
    DELETE FROM workspaces;
    DELETE FROM users;
  `);

  const insertUser = database.prepare(`
    INSERT INTO users (id, login, display_name, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertWorkspace = database.prepare(`
    INSERT INTO workspaces (
      id, type, display_name, root_path, branch, status, metadata_json, created_at, updated_at, last_activity_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSession = database.prepare(`
    INSERT INTO sessions (
      id, title, source, client_name, status, focus, focus_summary, current_task, progress, waiting_for,
      controller, active_workspace_id, owner_id, created_at, updated_at, last_activity_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertLink = database.prepare(`
    INSERT INTO session_workspaces (session_id, workspace_id, role, rank)
    VALUES (?, ?, ?, ?)
  `);
  const insertMessage = database.prepare(`
    INSERT INTO messages (
      id, session_id, role, content, content_type, metadata_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertContext = database.prepare(`
    INSERT INTO contexts (
      id, session_id, workspace_id, current_file_path, current_symbol, line_start, line_end, snippet,
      diff_text, metadata_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCommand = database.prepare(`
    INSERT INTO commands (
      id, session_id, command, args_json, status, result_text, created_at, updated_at, acknowledged_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEvent = database.prepare(`
    INSERT INTO events (id, session_id, workspace_id, event_type, payload_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertFile = database.prepare(`
    INSERT INTO files (
      id, workspace_id, path, is_directory, language, size_bytes, checksum, content_text, last_modified_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(workspace_id, path) DO UPDATE SET
      language = excluded.language,
      size_bytes = excluded.size_bytes,
      content_text = excluded.content_text,
      last_modified_at = excluded.last_modified_at,
      updated_at = excluded.updated_at
  `);

  for (const user of seed.users) {
    const timestamp = isoNow();
    insertUser.run(user.id, user.login, user.displayName, timestamp, timestamp);
  }

  for (const workspace of seed.workspaces) {
    insertWorkspace.run(
      workspace.id,
      workspace.type,
      workspace.displayName,
      workspace.rootPath,
      workspace.branch ?? null,
      workspace.status,
      serializeJson({}),
      workspace.createdAt.toISOString(),
      workspace.updatedAt.toISOString(),
      workspace.lastActivityAt.toISOString()
    );
  }

  for (const session of seed.sessions) {
    insertSession.run(
      session.id,
      session.title,
      session.source,
      session.clientName,
      session.status,
      session.focus ? 1 : 0,
      null,
      session.currentTask,
      session.progress,
      null,
      session.controller,
      session.activeWorkspaceId,
      session.ownerId,
      session.createdAt.toISOString(),
      session.updatedAt.toISOString(),
      session.lastActivityAt.toISOString()
    );
  }

  for (const link of seed.sessionWorkspaces) {
    insertLink.run(link.sessionId, link.workspaceId, link.role, link.rank);
  }

  for (const message of seed.messages) {
    insertMessage.run(
      message.id,
      message.sessionId,
      message.role,
      message.content,
      message.contentType,
      serializeJson({}),
      message.createdAt.toISOString(),
      message.updatedAt.toISOString()
    );
  }

  for (const context of seed.contexts) {
    insertContext.run(
      context.id,
      context.sessionId,
      context.workspaceId,
      context.currentFilePath,
      context.currentSymbol,
      context.lineStart,
      context.lineEnd,
      context.snippet,
      context.diffText,
      serializeJson({}),
      context.createdAt.toISOString(),
      context.updatedAt.toISOString()
    );
  }

  for (const command of seed.commands) {
    insertCommand.run(
      command.id,
      command.sessionId,
      command.command,
      serializeJson(command.argsJson),
      command.status,
      command.resultText,
      command.createdAt.toISOString(),
      command.updatedAt.toISOString(),
      command.acknowledgedAt.toISOString(),
      command.completedAt.toISOString()
    );
  }

  for (const event of seed.events) {
    insertEvent.run(
      event.id,
      event.sessionId ?? null,
      event.workspaceId ?? null,
      event.eventType,
      serializeJson(event.payloadJson),
      event.createdAt.toISOString()
    );
  }

  const specWorkspace = seed.workspaces.find((workspace) => workspace.id === "ws_spec");
  if (!specWorkspace) {
    return;
  }

  const candidates = [
    "v1_OPENSPEC.md",
    "mon_mar_30_2026_session_control_in_feishu_for_ai.md",
    "v1_session.json"
  ];

  for (const relativeFilePath of candidates) {
    const absoluteFilePath = path.join(specWorkspace.rootPath, relativeFilePath);
    if (!fs.existsSync(absoluteFilePath)) {
      continue;
    }

    const stat = fs.statSync(absoluteFilePath);
    if (!stat.isFile()) {
      continue;
    }

    const content = fs.readFileSync(absoluteFilePath, "utf8");
    const extension = path.extname(relativeFilePath).toLowerCase();
    const language =
      extension === ".md" ? "markdown" : extension === ".json" ? "json" : extension === ".ts" ? "typescript" : "plaintext";

    insertFile.run(
      `file_${specWorkspace.id}_${relativeFilePath.replaceAll(/[^a-zA-Z0-9]/g, "_")}`,
      specWorkspace.id,
      relativeFilePath,
      0,
      language,
      stat.size,
      null,
      content,
      stat.mtime.toISOString(),
      isoNow()
    );
  }
};

export const getDatabasePath = () => process.env.SESSION_HUB_DB_PATH ?? defaultDatabasePath;

export const closeDatabase = () => {
  if (globalDatabase.db) {
    globalDatabase.db.close();
    globalDatabase.db = undefined;
    globalDatabase.dbPath = undefined;
  }
};

export const initializeDatabase = (options?: { reset?: boolean; seedDemoData?: boolean }) => {
  const databasePath = getDatabasePath();
  ensureDirectory(databasePath);

  if (!globalDatabase.db || globalDatabase.dbPath !== databasePath) {
    closeDatabase();
    globalDatabase.db = new DatabaseSync(databasePath);
    globalDatabase.dbPath = databasePath;
  }

  const database = globalDatabase.db;
  if (options?.reset) {
    database.exec(resetSql);
  }
  database.exec(schemaSql);
  const row = database.prepare("SELECT COUNT(*) AS count FROM sessions").get() as { count: number };
  if ((options?.seedDemoData ?? true) && row.count === 0) {
    insertSeedData(database);
  }

  return database;
};

export const getDatabase = () => initializeDatabase();
