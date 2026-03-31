import { z } from "zod";

export const eventTypes = [
  "session.created",
  "session.updated",
  "session.focused",
  "message.created",
  "message.updated",
  "context.updated",
  "workspace.created",
  "workspace.updated",
  "workspace.tree_updated",
  "file.updated",
  "command.sent",
  "command.acknowledged",
  "command.completed"
] as const;

export const eventTypeSchema = z.enum(eventTypes);

export type EventType = z.infer<typeof eventTypeSchema>;
