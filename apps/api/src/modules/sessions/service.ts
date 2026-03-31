import type { DatabaseSync } from "node:sqlite";

import { createId, entriesWithoutUndefined, mapCommandRow, mapContextRow, mapMessageRow, mapSessionRow, mapWorkspaceRow, nowIso } from "../../lib/common";
import { StreamService } from "../stream/service";

type CreateSessionInput = {
  title: string;
  source: string;
  clientName?: string;
  ownerLogin?: string;
  activeWorkspaceId?: string;
  workspaceIds?: string[];
};

type UpdateSessionInput = {
  title?: string;
  status?: string;
  currentTask?: string | null;
  progress?: number | null;
  focus?: boolean;
  focusSummary?: string | null;
  activeWorkspaceId?: string | null;
  controller?: string | null;
  waitingFor?: string | null;
};

type CreateMessageInput = {
  role: string;
  content: string;
  contentType?: string;
  metadata?: Record<string, unknown>;
};

type UpdateContextInput = {
  workspaceId?: string | null;
  currentFilePath?: string | null;
  currentSymbol?: string | null;
  lineStart?: number | null;
  lineEnd?: number | null;
  snippet?: string | null;
  diffText?: string | null;
  metadata?: Record<string, unknown>;
};

type CreateCommandInput = {
  command: string;
  args?: Record<string, unknown>;
};

export class SessionService {
  constructor(
    private readonly database: DatabaseSync,
    private readonly streamService: StreamService
  ) {}

  private ensureOwner(ownerLogin?: string) {
    if (!ownerLogin) {
      return null;
    }

    const existing = this.database
      .prepare(
        `
          SELECT id
          FROM users
          WHERE login = ?
        `
      )
      .get(ownerLogin) as { id: string } | undefined;

    if (existing) {
      return existing.id;
    }

    const userId = createId("user");
    const timestamp = nowIso();
    this.database
      .prepare(
        `
          INSERT INTO users (id, login, display_name, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?)
        `
      )
      .run(userId, ownerLogin, ownerLogin, timestamp, timestamp);

    return userId;
  }

  private touchSession(sessionId: string) {
    const timestamp = nowIso();
    this.database
      .prepare(
        `
          UPDATE sessions
          SET updated_at = ?, last_activity_at = ?
          WHERE id = ?
        `
      )
      .run(timestamp, timestamp, sessionId);
  }

  private ensureSessionWorkspace(sessionId: string, workspaceId: string, role: "active" | "context", rank: number) {
    this.database
      .prepare(
        `
          INSERT OR IGNORE INTO session_workspaces (session_id, workspace_id, role, rank)
          VALUES (?, ?, ?, ?)
        `
      )
      .run(sessionId, workspaceId, role, rank);
  }

  private getSessionRow(sessionId: string) {
    return (
      this.database
        .prepare(
          `
            SELECT *
            FROM sessions
            WHERE id = ?
          `
        )
        .get(sessionId) as Record<string, unknown> | undefined
    ) ?? null;
  }

  listSessions() {
    const rows = this.database
      .prepare(
        `
          SELECT *
          FROM sessions
          ORDER BY last_activity_at DESC
        `
      )
      .all() as Record<string, unknown>[];

    return rows.map(mapSessionRow);
  }

  getSession(sessionId: string) {
    const row = this.getSessionRow(sessionId);
    if (!row) {
      return null;
    }

    const workspaces = this.database
      .prepare(
        `
          SELECT w.*, sw.role, sw.rank
          FROM workspaces w
          INNER JOIN session_workspaces sw ON sw.workspace_id = w.id
          WHERE sw.session_id = ?
          ORDER BY sw.rank ASC
        `
      )
      .all(sessionId) as Record<string, unknown>[];

    const ownerRow = row.owner_id
      ? ((this.database
          .prepare(
            `
          SELECT id, login, display_name
          FROM users
          WHERE id = ?
        `
          )
          .get(String(row.owner_id)) as Record<string, unknown> | undefined) ?? null)
      : null;

    return {
      ...mapSessionRow(row),
      owner: ownerRow
        ? {
            id: String(ownerRow.id),
            login: String(ownerRow.login),
            displayName: ownerRow.display_name ? String(ownerRow.display_name) : null
          }
        : null,
      workspaces: workspaces.map(mapWorkspaceRow)
    };
  }

  createSession(input: CreateSessionInput) {
    const sessionId = createId("sess");
    const ownerId = this.ensureOwner(input.ownerLogin);
    const timestamp = nowIso();
    const activeWorkspaceId = input.activeWorkspaceId ?? input.workspaceIds?.[0] ?? null;

    this.database
      .prepare(
        `
          INSERT INTO sessions (
            id, title, source, client_name, status, focus, focus_summary, current_task, progress, waiting_for,
            controller, active_workspace_id, owner_id, created_at, updated_at, last_activity_at
          ) VALUES (?, ?, ?, ?, 'idle', 0, NULL, NULL, NULL, NULL, NULL, ?, ?, ?, ?, ?)
        `
      )
      .run(sessionId, input.title, input.source, input.clientName ?? null, activeWorkspaceId, ownerId, timestamp, timestamp, timestamp);

    input.workspaceIds?.forEach((workspaceId, index) => {
      this.ensureSessionWorkspace(sessionId, workspaceId, workspaceId === activeWorkspaceId ? "active" : "context", index);
    });

    this.streamService.emit({
      type: "session.created",
      sessionId,
      workspaceId: activeWorkspaceId ?? undefined,
      payload: {
        title: input.title,
        source: input.source
      }
    });

    return this.getSession(sessionId);
  }

  updateSession(sessionId: string, input: UpdateSessionInput) {
    const entries = entriesWithoutUndefined({
      title: input.title,
      status: input.status,
      current_task: input.currentTask,
      progress: input.progress,
      focus: input.focus === undefined ? undefined : input.focus ? 1 : 0,
      focus_summary: input.focusSummary,
      active_workspace_id: input.activeWorkspaceId,
      controller: input.controller,
      waiting_for: input.waitingFor,
      updated_at: nowIso(),
      last_activity_at: nowIso()
    });

    if (entries.length === 0) {
      return this.getSession(sessionId);
    }

    const sql = `UPDATE sessions SET ${entries.map(([column]) => `${column} = ?`).join(", ")} WHERE id = ?`;
    this.database
      .prepare(sql)
      .run(...entries.map((entry) => entry[1] as string | number | null), sessionId);

    if (input.activeWorkspaceId) {
      this.ensureSessionWorkspace(sessionId, input.activeWorkspaceId, "active", 0);
    }

    const session = this.getSession(sessionId);
    if (!session) {
      return null;
    }

    this.streamService.emit({
      type: "session.updated",
      sessionId,
      workspaceId: session.activeWorkspaceId ?? undefined,
      payload: {
        status: session.status,
        currentTask: session.currentTask,
        progress: session.progress
      }
    });

    return session;
  }

  focusSession(sessionId: string, workspaceId?: string) {
    const timestamp = nowIso();
    this.database.prepare(`UPDATE sessions SET focus = 0, updated_at = ?`).run(timestamp);

    if (workspaceId) {
      this.ensureSessionWorkspace(sessionId, workspaceId, "active", 0);
    }

    this.database
      .prepare(
        `
          UPDATE sessions
          SET focus = 1, active_workspace_id = COALESCE(?, active_workspace_id), updated_at = ?, last_activity_at = ?
          WHERE id = ?
        `
      )
      .run(workspaceId ?? null, timestamp, timestamp, sessionId);

    const session = this.getSession(sessionId);
    if (!session) {
      return null;
    }

    this.streamService.emit({
      type: "session.focused",
      sessionId,
      workspaceId: session.activeWorkspaceId ?? undefined,
      payload: {
        focus: true
      }
    });

    return session;
  }

  listMessages(sessionId: string) {
    const rows = this.database
      .prepare(
        `
          SELECT *
          FROM messages
          WHERE session_id = ?
          ORDER BY created_at ASC
        `
      )
      .all(sessionId) as Record<string, unknown>[];

    return rows.map(mapMessageRow);
  }

  createMessage(sessionId: string, input: CreateMessageInput) {
    const messageId = createId("msg");
    const timestamp = nowIso();

    this.database
      .prepare(
        `
          INSERT INTO messages (
            id, session_id, role, content, content_type, metadata_json, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        messageId,
        sessionId,
        input.role,
        input.content,
        input.contentType ?? "text/plain",
        JSON.stringify(input.metadata ?? {}),
        timestamp,
        timestamp
      );

    this.touchSession(sessionId);

    const message = this.database
      .prepare(
        `
          SELECT *
          FROM messages
          WHERE id = ?
        `
      )
      .get(messageId) as Record<string, unknown>;

    this.streamService.emit({
      type: "message.created",
      sessionId,
      payload: {
        messageId,
        role: input.role
      }
    });

    return mapMessageRow(message);
  }

  getContext(sessionId: string) {
    const row = this.database
      .prepare(
        `
          SELECT *
          FROM contexts
          WHERE session_id = ?
          ORDER BY updated_at DESC
          LIMIT 1
        `
      )
      .get(sessionId) as Record<string, unknown> | undefined;

    return row ? mapContextRow(row) : null;
  }

  updateContext(sessionId: string, input: UpdateContextInput) {
    const existing = this.database
      .prepare(
        `
          SELECT id
          FROM contexts
          WHERE session_id = ?
          ORDER BY updated_at DESC
          LIMIT 1
        `
      )
      .get(sessionId) as { id: string } | undefined;

    const timestamp = nowIso();

    if (existing) {
      this.database
        .prepare(
          `
            UPDATE contexts
            SET workspace_id = COALESCE(?, workspace_id),
                current_file_path = COALESCE(?, current_file_path),
                current_symbol = COALESCE(?, current_symbol),
                line_start = COALESCE(?, line_start),
                line_end = COALESCE(?, line_end),
                snippet = COALESCE(?, snippet),
                diff_text = COALESCE(?, diff_text),
                metadata_json = ?,
                updated_at = ?
            WHERE id = ?
          `
        )
        .run(
          input.workspaceId ?? null,
          input.currentFilePath ?? null,
          input.currentSymbol ?? null,
          input.lineStart ?? null,
          input.lineEnd ?? null,
          input.snippet ?? null,
          input.diffText ?? null,
          JSON.stringify(input.metadata ?? {}),
          timestamp,
          existing.id
        );
    } else {
      this.database
        .prepare(
          `
            INSERT INTO contexts (
              id, session_id, workspace_id, current_file_path, current_symbol, line_start, line_end, snippet,
              diff_text, metadata_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .run(
          createId("ctx"),
          sessionId,
          input.workspaceId ?? null,
          input.currentFilePath ?? null,
          input.currentSymbol ?? null,
          input.lineStart ?? null,
          input.lineEnd ?? null,
          input.snippet ?? null,
          input.diffText ?? null,
          JSON.stringify(input.metadata ?? {}),
          timestamp,
          timestamp
        );
    }

    this.touchSession(sessionId);
    const context = this.getContext(sessionId);

    if (context) {
      this.streamService.emit({
        type: "context.updated",
        sessionId,
        workspaceId: context.workspaceId ?? undefined,
        payload: {
          currentFilePath: context.currentFilePath,
          currentSymbol: context.currentSymbol
        }
      });
    }

    return context;
  }

  private updateCommandStatus(commandId: string, status: string, sessionId: string, resultText?: string) {
    const timestamp = nowIso();
    this.database
      .prepare(
        `
          UPDATE commands
          SET status = ?, result_text = COALESCE(?, result_text), updated_at = ?,
              acknowledged_at = CASE WHEN ? = 'acknowledged' THEN ? ELSE acknowledged_at END,
              completed_at = CASE WHEN ? = 'completed' THEN ? ELSE completed_at END
          WHERE id = ?
        `
      )
      .run(status, resultText ?? null, timestamp, status, timestamp, status, timestamp, commandId);

    const row = this.database
      .prepare(
        `
          SELECT *
          FROM commands
          WHERE id = ?
        `
      )
      .get(commandId) as Record<string, unknown>;

    return mapCommandRow(row);
  }

  createCommand(sessionId: string, input: CreateCommandInput) {
    const commandId = createId("cmd");
    const timestamp = nowIso();

    this.database
      .prepare(
        `
          INSERT INTO commands (
            id, session_id, command, args_json, status, result_text, created_at, updated_at, acknowledged_at, completed_at
          ) VALUES (?, ?, ?, ?, 'sent', NULL, ?, ?, NULL, NULL)
        `
      )
      .run(commandId, sessionId, input.command, JSON.stringify(input.args ?? {}), timestamp, timestamp);

    this.touchSession(sessionId);

    this.streamService.emit({
      type: "command.sent",
      sessionId,
      payload: {
        commandId,
        command: input.command
      }
    });

    setTimeout(() => {
      const acknowledged = this.updateCommandStatus(commandId, "acknowledged", sessionId);
      this.streamService.emit({
        type: "command.acknowledged",
        sessionId,
        payload: {
          commandId: acknowledged.id
        }
      });
    }, 100);

    setTimeout(() => {
      const completed = this.updateCommandStatus(
        commandId,
        "completed",
        sessionId,
        `Command '${input.command}' completed in demo mode.`
      );
      this.streamService.emit({
        type: "command.completed",
        sessionId,
        payload: {
          commandId: completed.id,
          resultText: completed.resultText
        }
      });
      this.createMessage(sessionId, {
        role: "assistant",
        content: completed.resultText ?? "",
        contentType: "text/plain"
      });
    }, 300);

    return this.updateCommandStatus(commandId, "sent", sessionId);
  }
}
