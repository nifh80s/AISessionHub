import path from "node:path";

import { describe, expect, it } from "vitest";

import { buildDemoSeedData } from "../../prisma/seed-data";

describe("demo seed data", () => {
  it("creates one session that links multiple workspaces with one active workspace", () => {
    const workspaceRoot = path.resolve("E:/Sources/AISessionHub");
    const seed = buildDemoSeedData(workspaceRoot);

    expect(seed.sessions).toHaveLength(1);
    expect(seed.workspaces.length).toBeGreaterThanOrEqual(2);
    expect(seed.sessionWorkspaces).toHaveLength(2);

    const activeLinks = seed.sessionWorkspaces.filter((link) => link.role === "active");
    const contextLinks = seed.sessionWorkspaces.filter((link) => link.role === "context");

    expect(activeLinks).toHaveLength(1);
    expect(contextLinks).toHaveLength(1);
    expect(seed.sessions[0]?.activeWorkspaceId).toBe(activeLinks[0]?.workspaceId);
  });

  it("points one seeded workspace at the local reference spec folder", () => {
    const workspaceRoot = path.resolve("E:/Sources/AISessionHub");
    const seed = buildDemoSeedData(workspaceRoot);

    const specWorkspace = seed.workspaces.find((workspace) =>
      workspace.rootPath?.includes("mon_mar_30_2026_session_control_in_feishu_for_ai")
    );

    expect(specWorkspace).toBeDefined();
    expect(path.isAbsolute(specWorkspace?.rootPath ?? "")).toBe(true);
  });
});
