import { EventEmitter } from "node:events";
import type { DatabaseSync } from "node:sqlite";

import type { EventType, StreamEvent } from "@session-hub/shared";

import { createId, mapEventRow, nowIso } from "../../lib/common";

type StreamFilter = {
  sessionId?: string;
  workspaceId?: string;
};

const matchesFilter = (event: StreamEvent, filter?: StreamFilter) => {
  if (!filter) {
    return true;
  }

  if (filter.sessionId && event.sessionId !== filter.sessionId) {
    return false;
  }

  if (filter.workspaceId && event.workspaceId !== filter.workspaceId) {
    return false;
  }

  return true;
};

export class StreamService {
  private readonly emitter = new EventEmitter();

  constructor(private readonly database: DatabaseSync) {}

  emit(input: {
    type: EventType;
    sessionId?: string;
    workspaceId?: string;
    payload?: Record<string, unknown>;
  }) {
    const event = {
      id: createId("evt"),
      type: input.type,
      sessionId: input.sessionId ?? null,
      workspaceId: input.workspaceId ?? null,
      timestamp: nowIso(),
      payload: input.payload ?? {}
    } satisfies StreamEvent;

    this.database
      .prepare(
        `
          INSERT INTO events (id, session_id, workspace_id, event_type, payload_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        event.id,
        event.sessionId,
        event.workspaceId,
        event.type,
        JSON.stringify(event.payload),
        event.timestamp
      );

    this.emitter.emit("event", event);

    return event;
  }

  subscribe(listener: (event: StreamEvent) => void, filter?: StreamFilter) {
    const wrapped = (event: StreamEvent) => {
      if (matchesFilter(event, filter)) {
        listener(event);
      }
    };

    this.emitter.on("event", wrapped);

    return () => {
      this.emitter.off("event", wrapped);
    };
  }

  listSessionEvents(sessionId: string) {
    const rows = this.database
      .prepare(
        `
          SELECT id, session_id, workspace_id, event_type, payload_json, created_at
          FROM events
          WHERE session_id = ?
          ORDER BY created_at ASC
        `
      )
      .all(sessionId) as Record<string, unknown>[];

    return rows.map(mapEventRow);
  }

  close() {
    this.emitter.removeAllListeners();
  }
}
