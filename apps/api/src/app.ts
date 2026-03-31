import Fastify from "fastify";
import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import { ZodError } from "zod";

import {
  createCommandSchema,
  createMessageSchema,
  createSessionSchema,
  createWorkspaceSchema,
  focusSessionSchema,
  updateContextSchema,
  updateSessionSchema,
  updateWorkspaceSchema
} from "@session-hub/shared";
import { initializeDatabase } from "@session-hub/db";

import { fail, ok } from "./lib/common";
import { SessionService } from "./modules/sessions/service";
import { StreamService } from "./modules/stream/service";
import { WorkspaceService } from "./modules/workspaces/service";

export type BuildAppOptions = {
  disableWatchers?: boolean;
  seedDemoData?: boolean;
};

const getStatusFromError = (error: unknown) => {
  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: fail("VALIDATION_ERROR", "Request validation failed.", error.flatten())
    };
  }

  if (error instanceof Error) {
    const message = error.message;
    if (message.includes("not found")) {
      return {
        statusCode: 404,
        body: fail("NOT_FOUND", message)
      };
    }

    if (message.includes("workspace root") || message.includes("escapes workspace root") || message.includes("ENOENT")) {
      return {
        statusCode: 400,
        body: fail("WORKSPACE_IO_ERROR", message)
      };
    }

    return {
      statusCode: 500,
      body: fail("INTERNAL_ERROR", message)
    };
  }

  return {
    statusCode: 500,
    body: fail("INTERNAL_ERROR", "Unexpected server error.")
  };
};

export const buildApp = async (options: BuildAppOptions = {}) => {
  const database = initializeDatabase({
    seedDemoData: options.seedDemoData ?? true
  });

  const streamService = new StreamService(database);
  const workspaceService = new WorkspaceService(database, streamService);
  const sessionService = new SessionService(database, streamService);

  if (!options.disableWatchers) {
    workspaceService.startWatchingWorkspaces();
  }

  const app = Fastify({
    logger: false
  });

  app.register(cors, {
    origin: true
  });

  app.register(sensible);

  app.setErrorHandler((error, _request, reply) => {
    const normalized = getStatusFromError(error);
    reply.status(normalized.statusCode).send(normalized.body);
  });

  app.get("/api/v1/sessions", async () =>
    ok({
      sessions: sessionService.listSessions()
    })
  );

  app.post("/api/v1/sessions", async (request, reply) => {
    const input = createSessionSchema.parse(request.body ?? {});
    const session = sessionService.createSession(input);

    reply.status(201);
    return ok({
      session
    });
  });

  app.get("/api/v1/sessions/:sessionId", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const session = sessionService.getSession(sessionId);

    if (!session) {
      reply.status(404);
      return fail("NOT_FOUND", `Session ${sessionId} not found.`);
    }

    return ok({
      session
    });
  });

  app.patch("/api/v1/sessions/:sessionId", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const input = updateSessionSchema.parse(request.body ?? {});
    const session = sessionService.updateSession(sessionId, input);

    if (!session) {
      reply.status(404);
      return fail("NOT_FOUND", `Session ${sessionId} not found.`);
    }

    return ok({
      session
    });
  });

  app.post("/api/v1/sessions/:sessionId/focus", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const input = focusSessionSchema.parse(request.body ?? {});
    const session = sessionService.focusSession(sessionId, input.workspaceId);

    if (!session) {
      reply.status(404);
      return fail("NOT_FOUND", `Session ${sessionId} not found.`);
    }

    return ok({
      session
    });
  });

  app.get("/api/v1/sessions/:sessionId/messages", async (request) => {
    const { sessionId } = request.params as { sessionId: string };
    return ok({
      messages: sessionService.listMessages(sessionId)
    });
  });

  app.post("/api/v1/sessions/:sessionId/messages", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const input = createMessageSchema.parse(request.body ?? {});
    const message = sessionService.createMessage(sessionId, input);

    reply.status(201);
    return ok({
      message
    });
  });

  app.get("/api/v1/sessions/:sessionId/context", async (request) => {
    const { sessionId } = request.params as { sessionId: string };
    return ok({
      context: sessionService.getContext(sessionId)
    });
  });

  app.patch("/api/v1/sessions/:sessionId/context", async (request) => {
    const { sessionId } = request.params as { sessionId: string };
    const input = updateContextSchema.parse(request.body ?? {});
    return ok({
      context: sessionService.updateContext(sessionId, input)
    });
  });

  app.get("/api/v1/sessions/:sessionId/events", async (request) => {
    const { sessionId } = request.params as { sessionId: string };
    return ok({
      events: streamService.listSessionEvents(sessionId)
    });
  });

  app.post("/api/v1/sessions/:sessionId/commands", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const input = createCommandSchema.parse(request.body ?? {});
    const command = sessionService.createCommand(sessionId, input);

    reply.status(202);
    return ok({
      command
    });
  });

  app.get("/api/v1/workspaces", async () =>
    ok({
      workspaces: workspaceService.listWorkspaces()
    })
  );

  app.post("/api/v1/workspaces", async (request, reply) => {
    const input = createWorkspaceSchema.parse(request.body ?? {});
    const workspace = workspaceService.createWorkspace(input);

    reply.status(201);
    return ok({
      workspace
    });
  });

  app.get("/api/v1/workspaces/:workspaceId", async (request, reply) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const workspace = workspaceService.getWorkspace(workspaceId);

    if (!workspace) {
      reply.status(404);
      return fail("NOT_FOUND", `Workspace ${workspaceId} not found.`);
    }

    return ok({
      workspace
    });
  });

  app.patch("/api/v1/workspaces/:workspaceId", async (request, reply) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const input = updateWorkspaceSchema.parse(request.body ?? {});
    const workspace = workspaceService.updateWorkspace(workspaceId, input);

    if (!workspace) {
      reply.status(404);
      return fail("NOT_FOUND", `Workspace ${workspaceId} not found.`);
    }

    return ok({
      workspace
    });
  });

  app.get("/api/v1/workspaces/:workspaceId/tree", async (request, reply) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const query = request.query as { depth?: string; includeHidden?: string };
    const tree = workspaceService.getWorkspaceTree(workspaceId, {
      depth: query.depth ? Number(query.depth) : undefined,
      includeHidden: query.includeHidden === "true"
    });

    if (!tree) {
      reply.status(404);
      return fail("NOT_FOUND", `Workspace ${workspaceId} not found.`);
    }

    return ok(tree);
  });

  app.get("/api/v1/workspaces/:workspaceId/files/*", async (request, reply) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const wildcardPath = String((request.params as Record<string, unknown>)["*"] ?? "");

    if (wildcardPath.endsWith("/diff")) {
      const diff = workspaceService.getWorkspaceDiff(workspaceId, wildcardPath.slice(0, -5));
      if (!diff) {
        reply.status(404);
        return fail("NOT_FOUND", `Workspace ${workspaceId} not found.`);
      }

      return ok({
        diff
      });
    }

    const file = workspaceService.getWorkspaceFile(workspaceId, wildcardPath);
    if (!file) {
      reply.status(404);
      return fail("NOT_FOUND", `Workspace ${workspaceId} not found.`);
    }

    return ok({
      file
    });
  });

  app.get("/api/v1/workspaces/:workspaceId/search", async (request, reply) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const { q } = request.query as { q?: string };
    if (!q) {
      reply.status(400);
      return fail("VALIDATION_ERROR", "Missing required search query parameter 'q'.");
    }

    const search = workspaceService.searchWorkspace(workspaceId, q);
    if (!search) {
      reply.status(404);
      return fail("NOT_FOUND", `Workspace ${workspaceId} not found.`);
    }

    return ok(search);
  });

  app.get("/api/v1/stream", async (request, reply) => {
    const { sessionId, workspaceId, probe } = request.query as {
      sessionId?: string;
      workspaceId?: string;
      probe?: string;
    };

    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    });
    reply.raw.write("retry: 1500\n");
    reply.raw.write(": connected\n\n");

    if (probe === "1" || process.env.NODE_ENV === "test") {
      reply.raw.end();
      return reply;
    }

    const unsubscribe = streamService.subscribe(
      (event) => {
        reply.raw.write(`event: ${event.type}\n`);
        reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
      },
      {
        sessionId,
        workspaceId
      }
    );

    const heartbeat = setInterval(() => {
      reply.raw.write(`: heartbeat ${Date.now()}\n\n`);
    }, 15000);

    request.raw.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
      reply.raw.end();
    });

    return reply;
  });

  app.addHook("onClose", async () => {
    workspaceService.close();
    streamService.close();
  });

  await app.ready();
  return app;
};
