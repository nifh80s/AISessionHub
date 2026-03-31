import { describe, expect, it } from "vitest";

import {
  apiResponseSchema,
  sessionDetailSchema,
  streamEventSchema,
  workspaceTreeNodeSchema
} from "../contracts";

describe("shared contracts", () => {
  it("parses the standard api response envelope", () => {
    const parsed = apiResponseSchema.parse({
      ok: true,
      data: {
        value: "hello"
      },
      error: null
    });

    expect(parsed.ok).toBe(true);
    expect(parsed.data).toEqual({ value: "hello" });
  });

  it("parses a session detail payload with multiple workspaces", () => {
    const parsed = sessionDetailSchema.parse({
      id: "sess_demo",
      title: "Implement Session Hub",
      source: "codex",
      clientName: "Codex",
      status: "running",
      focus: true,
      progress: 0.42,
      currentTask: "Building the api",
      lastActivityAt: "2026-03-31T10:00:00.000Z",
      createdAt: "2026-03-31T09:00:00.000Z",
      updatedAt: "2026-03-31T10:00:00.000Z",
      activeWorkspaceId: "ws_active",
      workspaces: [
        {
          id: "ws_active",
          displayName: "AISessionHub",
          type: "directory",
          rootPath: "E:/Sources/AISessionHub",
          role: "active",
          rank: 0,
          status: "ready",
          createdAt: "2026-03-31T09:00:00.000Z",
          updatedAt: "2026-03-31T09:00:00.000Z"
        },
        {
          id: "ws_context",
          displayName: "Reference Spec",
          type: "mono_slice",
          rootPath: "E:/Sources/AISessionHub/mon_mar_30_2026_session_control_in_feishu_for_ai",
          role: "context",
          rank: 1,
          status: "ready",
          createdAt: "2026-03-31T09:00:00.000Z",
          updatedAt: "2026-03-31T09:00:00.000Z"
        }
      ]
    });

    expect(parsed.workspaces).toHaveLength(2);
    expect(parsed.workspaces[0]?.role).toBe("active");
    expect(parsed.activeWorkspaceId).toBe("ws_active");
  });

  it("parses workspace tree nodes recursively", () => {
    const parsed = workspaceTreeNodeSchema.parse({
      name: "src",
      path: "src",
      isDirectory: true,
      children: [
        {
          name: "index.ts",
          path: "src/index.ts",
          isDirectory: false,
          sizeBytes: 128
        }
      ]
    });

    expect(parsed.children?.[0]?.path).toBe("src/index.ts");
  });

  it("accepts the standardized stream event format", () => {
    const parsed = streamEventSchema.parse({
      id: "evt_demo",
      type: "session.updated",
      sessionId: "sess_demo",
      workspaceId: "ws_active",
      timestamp: "2026-03-31T10:00:00.000Z",
      payload: {
        status: "running"
      }
    });

    expect(parsed.type).toBe("session.updated");
    expect(parsed.payload).toEqual({ status: "running" });
  });
});
