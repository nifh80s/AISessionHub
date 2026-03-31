import type {
  Context,
  FileContent,
  Message,
  SearchResult,
  SessionDetail,
  SessionListItem,
  StreamEvent,
  WorkspaceSummary,
  WorkspaceTreeNode
} from "@session-hub/shared";

const defaultApiBaseUrl = "http://127.0.0.1:3001";

export const getApiBaseUrl = () =>
  process.env.SESSION_HUB_API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? defaultApiBaseUrl;

const request = async <T>(endpoint: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });

  const payload = (await response.json()) as {
    ok: boolean;
    data: T;
    error: {
      message: string;
    } | null;
  };

  if (!response.ok || !payload.ok) {
    throw new Error(payload.error?.message ?? `Request failed for ${endpoint}`);
  }

  return payload.data;
};

export const getSessions = () => request<{ sessions: SessionListItem[] }>("/api/v1/sessions");

export const getSession = (sessionId: string) =>
  request<{ session: SessionDetail }>(`/api/v1/sessions/${sessionId}`);

export const getSessionMessages = (sessionId: string) =>
  request<{ messages: Message[] }>(`/api/v1/sessions/${sessionId}/messages`);

export const getSessionContext = (sessionId: string) =>
  request<{ context: Context | null }>(`/api/v1/sessions/${sessionId}/context`);

export const getWorkspaces = () => request<{ workspaces: WorkspaceSummary[] }>("/api/v1/workspaces");

export const getWorkspaceTree = (workspaceId: string) =>
  request<{ workspaceId: string; rootPath: string | null; nodes: WorkspaceTreeNode[] }>(
    `/api/v1/workspaces/${workspaceId}/tree`
  );

export const getWorkspaceFile = (workspaceId: string, filePath: string) =>
  request<{ file: FileContent }>(
    `/api/v1/workspaces/${workspaceId}/files/${filePath
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/")}`
  );

export const getWorkspaceSearch = (workspaceId: string, query: string) =>
  request<{ workspaceId: string; query: string; results: SearchResult[] }>(
    `/api/v1/workspaces/${workspaceId}/search?q=${encodeURIComponent(query)}`
  );

export const sendCommand = (sessionId: string, command: string) =>
  request<{ command: { id: string } }>(`/api/v1/sessions/${sessionId}/commands`, {
    method: "POST",
    body: JSON.stringify({
      command
    })
  });

export const createMessage = (sessionId: string, content: string) =>
  request<{ message: Message }>(`/api/v1/sessions/${sessionId}/messages`, {
    method: "POST",
    body: JSON.stringify({
      role: "user",
      content,
      contentType: "text/plain"
    })
  });

export const createEventSource = (query?: { sessionId?: string; workspaceId?: string }) => {
  const url = new URL("/api/v1/stream", getApiBaseUrl());
  if (query?.sessionId) {
    url.searchParams.set("sessionId", query.sessionId);
  }
  if (query?.workspaceId) {
    url.searchParams.set("workspaceId", query.workspaceId);
  }

  return new EventSource(url.toString());
};

export type StreamPayload = StreamEvent;
