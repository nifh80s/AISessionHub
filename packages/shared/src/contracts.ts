import { z } from "zod";

import { eventTypeSchema } from "./events";

export const sessionStatusSchema = z.enum([
  "idle",
  "running",
  "waiting",
  "error",
  "done"
]);

export const workspaceTypeSchema = z.enum([
  "repo",
  "directory",
  "mono_slice",
  "virtual"
]);

export const workspaceRoleSchema = z.enum(["active", "context"]);

export const workspaceStatusSchema = z.enum([
  "ready",
  "indexing",
  "unavailable"
]);

export const messageRoleSchema = z.enum([
  "user",
  "assistant",
  "system",
  "tool"
]);

export const commandStatusSchema = z.enum([
  "sent",
  "acknowledged",
  "completed",
  "failed"
]);

export const isoDateTimeSchema = z.string().datetime();

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional()
});

export const apiResponseSchema = z.object({
  ok: z.boolean(),
  data: z.unknown(),
  error: apiErrorSchema.nullable()
});

export const createApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    ok: z.literal(true),
    data: dataSchema,
    error: z.null()
  });

export const createApiErrorResponseSchema = () =>
  z.object({
    ok: z.literal(false),
    data: z.null(),
    error: apiErrorSchema
  });

export const workspaceSummarySchema = z.object({
  id: z.string(),
  type: workspaceTypeSchema,
  displayName: z.string(),
  rootPath: z.string().nullable().optional(),
  repoOwner: z.string().nullable().optional(),
  repoName: z.string().nullable().optional(),
  branch: z.string().nullable().optional(),
  commitSha: z.string().nullable().optional(),
  role: workspaceRoleSchema.optional(),
  rank: z.number().int().optional(),
  status: workspaceStatusSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  lastAccessedAt: isoDateTimeSchema.nullable().optional(),
  lastActivityAt: isoDateTimeSchema.nullable().optional()
});

export const sessionListItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  source: z.string(),
  clientName: z.string().nullable().optional(),
  status: sessionStatusSchema,
  focus: z.boolean(),
  progress: z.number().min(0).max(1).nullable().optional(),
  currentTask: z.string().nullable().optional(),
  lastActivityAt: isoDateTimeSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema
});

export const sessionDetailSchema = sessionListItemSchema.extend({
  controller: z.string().nullable().optional(),
  waitingFor: z.string().nullable().optional(),
  focusSummary: z.string().nullable().optional(),
  activeWorkspaceId: z.string().nullable().optional(),
  owner: z
    .object({
      id: z.string(),
      login: z.string(),
      displayName: z.string().nullable().optional()
    })
    .nullable()
    .optional(),
  workspaces: z.array(workspaceSummarySchema)
});

export const messageSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  role: messageRoleSchema,
  content: z.string(),
  contentType: z.string(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema.optional()
});

export const contextSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  workspaceId: z.string().nullable().optional(),
  currentFilePath: z.string().nullable().optional(),
  currentSymbol: z.string().nullable().optional(),
  lineStart: z.number().int().nullable().optional(),
  lineEnd: z.number().int().nullable().optional(),
  snippet: z.string().nullable().optional(),
  diffText: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema
});

export const commandSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  command: z.string(),
  args: z.record(z.string(), z.unknown()).optional(),
  status: commandStatusSchema,
  resultText: z.string().nullable().optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  acknowledgedAt: isoDateTimeSchema.nullable().optional(),
  completedAt: isoDateTimeSchema.nullable().optional()
});

export const streamEventSchema = z.object({
  id: z.string(),
  type: eventTypeSchema,
  sessionId: z.string().nullable().optional(),
  workspaceId: z.string().nullable().optional(),
  timestamp: isoDateTimeSchema,
  payload: z.record(z.string(), z.unknown())
});

type WorkspaceTreeNodeModel = {
  name: string;
  path: string;
  isDirectory: boolean;
  sizeBytes?: number | undefined;
  language?: string | undefined;
  children?: WorkspaceTreeNodeModel[] | undefined;
};

export const workspaceTreeNodeSchema: z.ZodType<WorkspaceTreeNodeModel> = z.lazy(() =>
  z.object({
    name: z.string(),
    path: z.string(),
    isDirectory: z.boolean(),
    sizeBytes: z.number().int().optional(),
    language: z.string().optional(),
    children: z.array(workspaceTreeNodeSchema).optional()
  })
);

export const fileContentSchema = z.object({
  workspaceId: z.string(),
  path: z.string(),
  name: z.string(),
  language: z.string().nullable().optional(),
  sizeBytes: z.number().int(),
  content: z.string(),
  isBinary: z.boolean(),
  lastModifiedAt: isoDateTimeSchema.nullable().optional()
});

export const fileDiffSchema = z.object({
  workspaceId: z.string(),
  path: z.string(),
  diff: z.string(),
  source: z.enum(["git", "snapshot", "empty"])
});

export const searchResultSchema = z.object({
  path: z.string(),
  lineNumber: z.number().int(),
  lineText: z.string(),
  submatches: z.array(
    z.object({
      start: z.number().int(),
      end: z.number().int(),
      text: z.string()
    })
  )
});

export const createSessionSchema = z.object({
  title: z.string().min(1),
  source: z.string().min(1),
  clientName: z.string().optional(),
  ownerLogin: z.string().optional(),
  activeWorkspaceId: z.string().optional(),
  workspaceIds: z.array(z.string()).optional()
});

export const updateSessionSchema = z.object({
  title: z.string().min(1).optional(),
  status: sessionStatusSchema.optional(),
  currentTask: z.string().nullable().optional(),
  progress: z.number().min(0).max(1).nullable().optional(),
  focus: z.boolean().optional(),
  focusSummary: z.string().nullable().optional(),
  activeWorkspaceId: z.string().nullable().optional(),
  controller: z.string().nullable().optional(),
  waitingFor: z.string().nullable().optional()
});

export const focusSessionSchema = z.object({
  workspaceId: z.string().optional(),
  focus: z.boolean().default(true)
});

export const createMessageSchema = z.object({
  role: messageRoleSchema,
  content: z.string().min(1),
  contentType: z.string().default("text/plain"),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export const updateContextSchema = z.object({
  workspaceId: z.string().nullable().optional(),
  currentFilePath: z.string().nullable().optional(),
  currentSymbol: z.string().nullable().optional(),
  lineStart: z.number().int().nullable().optional(),
  lineEnd: z.number().int().nullable().optional(),
  snippet: z.string().nullable().optional(),
  diffText: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export const createWorkspaceSchema = z.object({
  type: workspaceTypeSchema,
  displayName: z.string().min(1),
  rootPath: z.string().optional(),
  repoOwner: z.string().optional(),
  repoName: z.string().optional(),
  branch: z.string().optional(),
  commitSha: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export const updateWorkspaceSchema = z.object({
  displayName: z.string().min(1).optional(),
  status: workspaceStatusSchema.optional(),
  branch: z.string().nullable().optional(),
  commitSha: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export const createCommandSchema = z.object({
  command: z.string().min(1),
  args: z.record(z.string(), z.unknown()).optional()
});

export type ApiResponse = z.infer<typeof apiResponseSchema>;
export type SessionDetail = z.infer<typeof sessionDetailSchema>;
export type SessionListItem = z.infer<typeof sessionListItemSchema>;
export type WorkspaceSummary = z.infer<typeof workspaceSummarySchema>;
export type Message = z.infer<typeof messageSchema>;
export type Context = z.infer<typeof contextSchema>;
export type Command = z.infer<typeof commandSchema>;
export type StreamEvent = z.infer<typeof streamEventSchema>;
export type WorkspaceTreeNode = z.infer<typeof workspaceTreeNodeSchema>;
export type FileContent = z.infer<typeof fileContentSchema>;
export type FileDiff = z.infer<typeof fileDiffSchema>;
export type SearchResult = z.infer<typeof searchResultSchema>;
