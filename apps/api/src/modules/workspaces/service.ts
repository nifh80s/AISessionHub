import fs from "node:fs";
import { watch, type FSWatcher } from "chokidar";
import type { DatabaseSync } from "node:sqlite";

import { createId, entriesWithoutUndefined, mapSessionRow, mapWorkspaceRow, nowIso } from "../../lib/common";
import {
  createSnapshotDiff,
  decodeWildcardPath,
  readGitDiff,
  readWorkspaceFile,
  readWorkspaceTree,
  requireWorkspaceRoot,
  searchWorkspaceFiles
} from "../../lib/filesystem";
import { StreamService } from "../stream/service";

type CreateWorkspaceInput = {
  type: string;
  displayName: string;
  rootPath?: string;
  repoOwner?: string;
  repoName?: string;
  branch?: string;
  commitSha?: string;
  metadata?: Record<string, unknown>;
};

type UpdateWorkspaceInput = {
  displayName?: string;
  status?: string;
  branch?: string | null;
  commitSha?: string | null;
  metadata?: Record<string, unknown>;
};

export class WorkspaceService {
  private readonly watchers = new Map<string, FSWatcher>();

  constructor(
    private readonly database: DatabaseSync,
    private readonly streamService: StreamService
  ) {}

  private getWorkspaceRow(workspaceId: string) {
    const row = this.database
      .prepare(
        `
          SELECT *
          FROM workspaces
          WHERE id = ?
        `
      )
      .get(workspaceId) as Record<string, unknown> | undefined;

    return row ?? null;
  }

  private updateWorkspaceActivity(workspaceId: string) {
    const timestamp = nowIso();
    this.database
      .prepare(
        `
          UPDATE workspaces
          SET updated_at = ?, last_activity_at = ?
          WHERE id = ?
        `
      )
      .run(timestamp, timestamp, workspaceId);
  }

  private syncSnapshotIfMissing(workspaceId: string, file: { path: string; language?: string | null; sizeBytes: number; content: string; lastModifiedAt?: string | null }) {
    this.database
      .prepare(
        `
          INSERT OR IGNORE INTO files (
            id, workspace_id, path, is_directory, language, size_bytes, checksum, content_text, last_modified_at, updated_at
          ) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        createId("file"),
        workspaceId,
        file.path,
        file.language ?? null,
        file.sizeBytes,
        null,
        file.content,
        file.lastModifiedAt ?? null,
        nowIso()
      );
  }

  private ensureWatcherForWorkspace(workspaceId: string) {
    if (this.watchers.has(workspaceId)) {
      return;
    }

    const row = this.getWorkspaceRow(workspaceId);
    if (!row || String(row.type) === "virtual" || !row.root_path) {
      return;
    }

    const workspace = mapWorkspaceRow(row);
    const rootPath = requireWorkspaceRoot(workspace);

    if (!fs.existsSync(rootPath)) {
      return;
    }

    const watcher = watch(rootPath, {
      ignoreInitial: true,
      ignored: (absolutePath) =>
        absolutePath.includes("\\.git\\") ||
        absolutePath.includes("\\node_modules\\") ||
        absolutePath.endsWith(".git") ||
        absolutePath.endsWith("node_modules")
    });

    watcher.on("all", (changeType, absolutePath) => {
      const relativePath = absolutePath.startsWith(rootPath)
        ? absolutePath.slice(rootPath.length).replace(/^[/\\]+/, "").replaceAll("\\", "/")
        : "";

      this.updateWorkspaceActivity(workspaceId);
      this.streamService.emit({
        type: "workspace.tree_updated",
        workspaceId,
        payload: {
          changeType,
          path: relativePath
        }
      });

      if (relativePath.length > 0) {
        this.streamService.emit({
          type: "file.updated",
          workspaceId,
          payload: {
            changeType,
            path: relativePath
          }
        });
      }
    });

    this.watchers.set(workspaceId, watcher);
  }

  startWatchingWorkspaces() {
    const rows = this.database
      .prepare(
        `
          SELECT id
          FROM workspaces
          WHERE root_path IS NOT NULL AND type != 'virtual'
        `
      )
      .all() as { id: string }[];

    rows.forEach((row) => {
      this.ensureWatcherForWorkspace(row.id);
    });
  }

  close() {
    for (const watcher of this.watchers.values()) {
      void watcher.close();
    }

    this.watchers.clear();
  }

  listWorkspaces() {
    const rows = this.database
      .prepare(
        `
          SELECT w.*, COUNT(sw.session_id) AS linked_sessions_count
          FROM workspaces w
          LEFT JOIN session_workspaces sw ON sw.workspace_id = w.id
          GROUP BY w.id
          ORDER BY COALESCE(w.last_activity_at, w.updated_at) DESC
        `
      )
      .all() as Record<string, unknown>[];

    return rows.map((row) => ({
      ...mapWorkspaceRow(row),
      linkedSessionsCount: Number(row.linked_sessions_count ?? 0)
    }));
  }

  getWorkspace(workspaceId: string) {
    const row = this.getWorkspaceRow(workspaceId);
    if (!row) {
      return null;
    }

    const linkedSessions = this.database
      .prepare(
        `
          SELECT s.*
          FROM sessions s
          INNER JOIN session_workspaces sw ON sw.session_id = s.id
          WHERE sw.workspace_id = ?
          ORDER BY s.last_activity_at DESC
        `
      )
      .all(workspaceId) as Record<string, unknown>[];

    return {
      ...mapWorkspaceRow(row),
      linkedSessions: linkedSessions.map(mapSessionRow)
    };
  }

  createWorkspace(input: CreateWorkspaceInput) {
    const timestamp = nowIso();
    const workspaceId = createId("ws");

    this.database
      .prepare(
        `
          INSERT INTO workspaces (
            id, type, display_name, root_path, repo_owner, repo_name, branch, commit_sha, status, metadata_json,
            created_at, updated_at, last_accessed_at, last_activity_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        workspaceId,
        input.type,
        input.displayName,
        input.rootPath ?? null,
        input.repoOwner ?? null,
        input.repoName ?? null,
        input.branch ?? null,
        input.commitSha ?? null,
        "ready",
        JSON.stringify(input.metadata ?? {}),
        timestamp,
        timestamp,
        null,
        timestamp
      );

    this.ensureWatcherForWorkspace(workspaceId);
    const workspace = this.getWorkspace(workspaceId);

    this.streamService.emit({
      type: "workspace.created",
      workspaceId,
      payload: {
        displayName: input.displayName,
        type: input.type
      }
    });

    return workspace;
  }

  updateWorkspace(workspaceId: string, input: UpdateWorkspaceInput) {
    const entries = entriesWithoutUndefined({
      display_name: input.displayName,
      status: input.status,
      branch: input.branch,
      commit_sha: input.commitSha,
      metadata_json: input.metadata ? JSON.stringify(input.metadata) : undefined,
      updated_at: nowIso()
    });

    if (entries.length === 0) {
      return this.getWorkspace(workspaceId);
    }

    const sql = `UPDATE workspaces SET ${entries.map(([column]) => `${column} = ?`).join(", ")} WHERE id = ?`;
    this.database
      .prepare(sql)
      .run(...entries.map((entry) => entry[1] as string | number | null), workspaceId);

    const workspace = this.getWorkspace(workspaceId);
    if (!workspace) {
      return null;
    }

    this.streamService.emit({
      type: "workspace.updated",
      workspaceId,
      payload: {
        displayName: workspace.displayName,
        status: workspace.status
      }
    });

    return workspace;
  }

  getWorkspaceTree(workspaceId: string, options?: { depth?: number; includeHidden?: boolean }) {
    const workspace = this.getWorkspace(workspaceId);
    if (!workspace) {
      return null;
    }

    const nodes = readWorkspaceTree(workspace, options);
    this.updateWorkspaceActivity(workspaceId);

    return {
      workspaceId,
      rootPath: workspace.rootPath,
      nodes
    };
  }

  getWorkspaceFile(workspaceId: string, wildcardPath: string) {
    const workspace = this.getWorkspace(workspaceId);
    if (!workspace) {
      return null;
    }

    const decodedPath = decodeWildcardPath(wildcardPath);
    const file = readWorkspaceFile(workspace, decodedPath);

    this.syncSnapshotIfMissing(workspaceId, file);
    this.updateWorkspaceActivity(workspaceId);

    return file;
  }

  getWorkspaceDiff(workspaceId: string, wildcardPath: string) {
    const workspace = this.getWorkspace(workspaceId);
    if (!workspace) {
      return null;
    }

    const decodedPath = decodeWildcardPath(wildcardPath);
    const gitDiff = readGitDiff(workspace, decodedPath);
    if (gitDiff) {
      return {
        workspaceId,
        path: decodedPath,
        diff: gitDiff,
        source: "git" as const
      };
    }

    const snapshotRow = this.database
      .prepare(
        `
          SELECT content_text
          FROM files
          WHERE workspace_id = ? AND path = ?
        `
      )
      .get(workspaceId, decodedPath) as { content_text?: string } | undefined;

    const file = readWorkspaceFile(workspace, decodedPath);
    const diff = createSnapshotDiff(decodedPath, snapshotRow?.content_text ?? "", file.content);

    return {
      workspaceId,
      path: decodedPath,
      diff,
      source: diff.length > 0 ? ("snapshot" as const) : ("empty" as const)
    };
  }

  searchWorkspace(workspaceId: string, query: string) {
    const workspace = this.getWorkspace(workspaceId);
    if (!workspace) {
      return null;
    }

    const results = searchWorkspaceFiles(workspace, query);
    this.updateWorkspaceActivity(workspaceId);

    return {
      workspaceId,
      query,
      results
    };
  }
}
