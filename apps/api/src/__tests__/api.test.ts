import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { closeDatabase } from "@session-hub/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildApp } from "../app";

describe("session hub api", () => {
  let databasePath = "";
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeEach(async () => {
    databasePath = path.join(
      os.tmpdir(),
      `session-hub-api-${Date.now()}-${Math.random().toString(36).slice(2)}.sqlite`
    );
    process.env.SESSION_HUB_DB_PATH = databasePath;
    app = await buildApp({
      disableWatchers: true,
      seedDemoData: true
    });
  });

  afterEach(async () => {
    await app.close();
    closeDatabase();
    delete process.env.SESSION_HUB_DB_PATH;
    if (databasePath && fs.existsSync(databasePath)) {
      fs.rmSync(databasePath, { force: true });
    }
  });

  it("lists seeded sessions", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/sessions"
    });

    expect(response.statusCode).toBe(200);

    const payload = response.json();
    expect(payload.ok).toBe(true);
    expect(payload.data.sessions).toHaveLength(1);
    expect(payload.data.sessions[0].id).toBe("sess_demo");
  });

  it("returns session detail with linked active and context workspaces", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/sessions/sess_demo"
    });

    expect(response.statusCode).toBe(200);

    const payload = response.json();
    expect(payload.data.session.id).toBe("sess_demo");
    expect(payload.data.session.workspaces).toHaveLength(2);
    expect(payload.data.session.activeWorkspaceId).toBe("ws_spec");
  });

  it("returns a workspace tree and full file contents", async () => {
    const treeResponse = await app.inject({
      method: "GET",
      url: "/api/v1/workspaces/ws_spec/tree"
    });

    expect(treeResponse.statusCode).toBe(200);

    const treePayload = treeResponse.json();
    expect(treePayload.data.nodes.length).toBeGreaterThan(0);

    const fileResponse = await app.inject({
      method: "GET",
      url: "/api/v1/workspaces/ws_spec/files/v1_OPENSPEC.md"
    });

    expect(fileResponse.statusCode).toBe(200);

    const filePayload = fileResponse.json();
    expect(filePayload.data.file.path).toBe("v1_OPENSPEC.md");
    expect(filePayload.data.file.content).toContain("Session Hub");
  });

  it("searches within a workspace using the query string", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/workspaces/ws_spec/search?q=session_id"
    });

    expect(response.statusCode).toBe(200);

    const payload = response.json();
    expect(payload.data.results.length).toBeGreaterThan(0);
  });

  it("creates a user message and exposes the transcript", async () => {
    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/sessions/sess_demo/messages",
      payload: {
        role: "user",
        content: "继续实现 API",
        contentType: "text/plain"
      }
    });

    expect(createResponse.statusCode).toBe(201);

    const listResponse = await app.inject({
      method: "GET",
      url: "/api/v1/sessions/sess_demo/messages"
    });

    expect(listResponse.statusCode).toBe(200);

    const payload = listResponse.json();
    expect(payload.data.messages.at(-1).content).toBe("继续实现 API");
  });

  it("accepts command submission and exposes the event stream endpoint", async () => {
    const commandResponse = await app.inject({
      method: "POST",
      url: "/api/v1/sessions/sess_demo/commands",
      payload: {
        command: "summarize",
        args: {
          scope: "current_task"
        }
      }
    });

    expect(commandResponse.statusCode).toBe(202);

    const streamResponse = await app.inject({
      method: "GET",
      url: "/api/v1/stream"
    });

    expect(streamResponse.statusCode).toBe(200);
    expect(streamResponse.headers["content-type"]).toContain("text/event-stream");
  });
});
