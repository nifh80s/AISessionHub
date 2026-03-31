import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SessionWorkbench } from "../components/session-workbench";

describe("SessionWorkbench", () => {
  it("renders the required session detail regions", () => {
    render(
      <SessionWorkbench
        session={{
          id: "sess_demo",
          title: "Build Session Hub MVP",
          source: "codex",
          clientName: "Codex",
          status: "running",
          focus: true,
          progress: 0.35,
          currentTask: "Implement the api",
          controller: "web",
          waitingFor: null,
          focusSummary: null,
          activeWorkspaceId: "ws_spec",
          createdAt: "2026-03-31T10:00:00.000Z",
          updatedAt: "2026-03-31T10:10:00.000Z",
          lastActivityAt: "2026-03-31T10:10:00.000Z",
          owner: null,
          workspaces: [
            {
              id: "ws_spec",
              displayName: "Reference Session Control Spec",
              type: "mono_slice",
              rootPath: "E:/Sources/AISessionHub/mon_mar_30_2026_session_control_in_feishu_for_ai",
              role: "active",
              rank: 0,
              status: "ready",
              createdAt: "2026-03-31T10:00:00.000Z",
              updatedAt: "2026-03-31T10:10:00.000Z",
              lastActivityAt: "2026-03-31T10:10:00.000Z"
            }
          ]
        }}
        messages={[]}
        context={null}
        treeNodes={[]}
        file={null}
        onWorkspaceChange={vi.fn()}
        onFileSelect={vi.fn()}
        onCommandSubmit={vi.fn()}
      />
    );

    expect(screen.getByText("Workspaces")).toBeInTheDocument();
    expect(screen.getByText("Files")).toBeInTheDocument();
    expect(screen.getByText("Transcript")).toBeInTheDocument();
    expect(screen.getByText("Command Console")).toBeInTheDocument();
  });
});
