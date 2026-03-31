export const queryKeys = {
  sessions: ["sessions"] as const,
  session: (sessionId: string) => ["session", sessionId] as const,
  messages: (sessionId: string) => ["messages", sessionId] as const,
  context: (sessionId: string) => ["context", sessionId] as const,
  workspaces: ["workspaces"] as const,
  workspace: (workspaceId: string) => ["workspace", workspaceId] as const,
  tree: (workspaceId: string) => ["tree", workspaceId] as const,
  file: (workspaceId: string, filePath: string) => ["file", workspaceId, filePath] as const
};
