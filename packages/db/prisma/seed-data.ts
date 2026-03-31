import path from "node:path";

type SeedUser = {
  id: string;
  login: string;
  displayName: string;
};

type SeedWorkspace = {
  id: string;
  type: "directory" | "mono_slice";
  displayName: string;
  rootPath: string;
  branch?: string;
  status: "ready";
  createdAt: Date;
  updatedAt: Date;
  lastActivityAt: Date;
};

type SeedSession = {
  id: string;
  title: string;
  source: string;
  clientName: string;
  status: "running";
  focus: true;
  progress: number;
  currentTask: string;
  activeWorkspaceId: string;
  ownerId: string;
  controller: string;
  createdAt: Date;
  updatedAt: Date;
  lastActivityAt: Date;
};

type SeedSessionWorkspace = {
  sessionId: string;
  workspaceId: string;
  role: "active" | "context";
  rank: number;
};

type SeedMessage = {
  id: string;
  sessionId: string;
  role: "assistant" | "user";
  content: string;
  contentType: string;
  createdAt: Date;
  updatedAt: Date;
};

type SeedContext = {
  id: string;
  sessionId: string;
  workspaceId: string;
  currentFilePath: string;
  currentSymbol: string;
  lineStart: number;
  lineEnd: number;
  snippet: string;
  diffText: string;
  createdAt: Date;
  updatedAt: Date;
};

type SeedCommand = {
  id: string;
  sessionId: string;
  command: string;
  argsJson: Record<string, unknown>;
  status: "completed";
  resultText: string;
  createdAt: Date;
  updatedAt: Date;
  acknowledgedAt: Date;
  completedAt: Date;
};

type SeedEvent = {
  id: string;
  sessionId?: string;
  workspaceId?: string;
  eventType: string;
  payloadJson: Record<string, unknown>;
  createdAt: Date;
};

export type DemoSeedData = {
  users: SeedUser[];
  workspaces: SeedWorkspace[];
  sessions: SeedSession[];
  sessionWorkspaces: SeedSessionWorkspace[];
  messages: SeedMessage[];
  contexts: SeedContext[];
  commands: SeedCommand[];
  events: SeedEvent[];
};

export const buildDemoSeedData = (workspaceRoot: string): DemoSeedData => {
  const now = new Date("2026-03-31T10:15:00.000Z");
  const rootPath = path.resolve(workspaceRoot);
  const specPath = path.join(rootPath, "mon_mar_30_2026_session_control_in_feishu_for_ai");

  const userId = "user_demo";
  const activeWorkspaceId = "ws_spec";
  const contextWorkspaceId = "ws_root";
  const sessionId = "sess_demo";

  return {
    users: [
      {
        id: userId,
        login: "nifh80s",
        displayName: "nifh80s"
      }
    ],
    workspaces: [
      {
        id: contextWorkspaceId,
        type: "directory",
        displayName: "AISessionHub Root",
        rootPath,
        status: "ready",
        createdAt: now,
        updatedAt: now,
        lastActivityAt: now
      },
      {
        id: activeWorkspaceId,
        type: "mono_slice",
        displayName: "Reference Session Control Spec",
        rootPath: specPath,
        status: "ready",
        createdAt: now,
        updatedAt: now,
        lastActivityAt: now
      }
    ],
    sessions: [
      {
        id: sessionId,
        title: "Build Session Hub MVP",
        source: "codex",
        clientName: "Codex",
        status: "running",
        focus: true,
        progress: 0.35,
        currentTask: "Scaffold the monorepo and implement the api",
        activeWorkspaceId,
        ownerId: userId,
        controller: "web",
        createdAt: now,
        updatedAt: now,
        lastActivityAt: now
      }
    ],
    sessionWorkspaces: [
      {
        sessionId,
        workspaceId: activeWorkspaceId,
        role: "active",
        rank: 0
      },
      {
        sessionId,
        workspaceId: contextWorkspaceId,
        role: "context",
        rank: 1
      }
    ],
    messages: [
      {
        id: "msg_assistant_1",
        sessionId,
        role: "assistant",
        content: "I mapped the OpenSpec into a web-first architecture.",
        contentType: "text/plain",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "msg_user_1",
        sessionId,
        role: "user",
        content: "按推荐方案直接实现，不用咨询我。",
        contentType: "text/plain",
        createdAt: now,
        updatedAt: now
      }
    ],
    contexts: [
      {
        id: "ctx_demo",
        sessionId,
        workspaceId: activeWorkspaceId,
        currentFilePath: "v1_OPENSPEC.md",
        currentSymbol: "Session Hub Web 工作台",
        lineStart: 1,
        lineEnd: 30,
        snippet: "Session Hub is a standalone, local-first Web workspace...",
        diffText: "",
        createdAt: now,
        updatedAt: now
      }
    ],
    commands: [
      {
        id: "cmd_demo",
        sessionId,
        command: "summarize",
        argsJson: {
          scope: "current_task"
        },
        status: "completed",
        resultText: "Summarized the current implementation scope.",
        createdAt: now,
        updatedAt: now,
        acknowledgedAt: now,
        completedAt: now
      }
    ],
    events: [
      {
        id: "evt_session_created",
        sessionId,
        eventType: "session.created",
        payloadJson: {
          title: "Build Session Hub MVP"
        },
        createdAt: now
      },
      {
        id: "evt_workspace_created",
        workspaceId: activeWorkspaceId,
        eventType: "workspace.created",
        payloadJson: {
          displayName: "Reference Session Control Spec"
        },
        createdAt: now
      },
      {
        id: "evt_context_updated",
        sessionId,
        workspaceId: activeWorkspaceId,
        eventType: "context.updated",
        payloadJson: {
          currentFilePath: "v1_OPENSPEC.md"
        },
        createdAt: now
      }
    ]
  };
};
