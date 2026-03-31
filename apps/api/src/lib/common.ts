import { randomUUID } from "node:crypto";

export const ok = <T>(data: T) => ({
  ok: true,
  data,
  error: null
});

export const fail = (code: string, message: string, details?: unknown) => ({
  ok: false,
  data: null,
  error: {
    code,
    message,
    details
  }
});

export const createId = (prefix: string) => `${prefix}_${randomUUID().replaceAll("-", "")}`;

export const parseJsonText = <T>(value: unknown, fallback: T) => {
  if (typeof value !== "string" || value.length === 0) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const nowIso = () => new Date().toISOString();

export const normalizeNullable = <T>(value: T | null | undefined) =>
  value === undefined ? null : value;

export const normalizePathForApi = (value: string) => value.replaceAll("\\", "/").replace(/^\/+/, "");

export const mapWorkspaceRow = (row: Record<string, unknown>) => ({
  id: String(row.id),
  type: String(row.type),
  displayName: String(row.display_name),
  rootPath: row.root_path ? String(row.root_path) : null,
  repoOwner: row.repo_owner ? String(row.repo_owner) : null,
  repoName: row.repo_name ? String(row.repo_name) : null,
  branch: row.branch ? String(row.branch) : null,
  commitSha: row.commit_sha ? String(row.commit_sha) : null,
  role: row.role ? String(row.role) : undefined,
  rank: typeof row.rank === "number" ? row.rank : undefined,
  status: String(row.status),
  metadata: parseJsonText<Record<string, unknown>>(row.metadata_json, {}),
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
  lastAccessedAt: row.last_accessed_at ? String(row.last_accessed_at) : null,
  lastActivityAt: row.last_activity_at ? String(row.last_activity_at) : null
});

export const mapSessionRow = (row: Record<string, unknown>) => ({
  id: String(row.id),
  title: String(row.title),
  source: String(row.source),
  clientName: row.client_name ? String(row.client_name) : null,
  status: String(row.status),
  focus: Boolean(row.focus),
  progress: typeof row.progress === "number" ? row.progress : null,
  currentTask: row.current_task ? String(row.current_task) : null,
  controller: row.controller ? String(row.controller) : null,
  waitingFor: row.waiting_for ? String(row.waiting_for) : null,
  focusSummary: row.focus_summary ? String(row.focus_summary) : null,
  activeWorkspaceId: row.active_workspace_id ? String(row.active_workspace_id) : null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
  lastActivityAt: String(row.last_activity_at)
});

export const mapMessageRow = (row: Record<string, unknown>) => ({
  id: String(row.id),
  sessionId: String(row.session_id),
  role: String(row.role),
  content: String(row.content),
  contentType: String(row.content_type),
  metadata: parseJsonText<Record<string, unknown>>(row.metadata_json, {}),
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at)
});

export const mapContextRow = (row: Record<string, unknown>) => ({
  id: String(row.id),
  sessionId: String(row.session_id),
  workspaceId: row.workspace_id ? String(row.workspace_id) : null,
  currentFilePath: row.current_file_path ? String(row.current_file_path) : null,
  currentSymbol: row.current_symbol ? String(row.current_symbol) : null,
  lineStart: typeof row.line_start === "number" ? row.line_start : null,
  lineEnd: typeof row.line_end === "number" ? row.line_end : null,
  snippet: row.snippet ? String(row.snippet) : null,
  diffText: row.diff_text ? String(row.diff_text) : null,
  metadata: parseJsonText<Record<string, unknown>>(row.metadata_json, {}),
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at)
});

export const mapCommandRow = (row: Record<string, unknown>) => ({
  id: String(row.id),
  sessionId: String(row.session_id),
  command: String(row.command),
  args: parseJsonText<Record<string, unknown>>(row.args_json, {}),
  status: String(row.status),
  resultText: row.result_text ? String(row.result_text) : null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
  acknowledgedAt: row.acknowledged_at ? String(row.acknowledged_at) : null,
  completedAt: row.completed_at ? String(row.completed_at) : null
});

export const mapEventRow = (row: Record<string, unknown>) => ({
  id: String(row.id),
  type: String(row.event_type),
  sessionId: row.session_id ? String(row.session_id) : null,
  workspaceId: row.workspace_id ? String(row.workspace_id) : null,
  timestamp: String(row.created_at),
  payload: parseJsonText<Record<string, unknown>>(row.payload_json, {})
});

export const toBooleanInteger = (value: boolean | undefined) => (value ? 1 : 0);

export const entriesWithoutUndefined = (value: Record<string, unknown>) =>
  Object.entries(value).filter((entry) => entry[1] !== undefined);
