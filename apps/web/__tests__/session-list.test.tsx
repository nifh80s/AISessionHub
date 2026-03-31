import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SessionList } from "../components/session-list";

describe("SessionList", () => {
  it("renders session cards with status and progress", () => {
    render(
      <SessionList
        sessions={[
          {
            id: "sess_demo",
            title: "Build Session Hub MVP",
            source: "codex",
            clientName: "Codex",
            status: "running",
            focus: true,
            progress: 0.35,
            currentTask: "Implement the api",
            createdAt: "2026-03-31T10:00:00.000Z",
            updatedAt: "2026-03-31T10:10:00.000Z",
            lastActivityAt: "2026-03-31T10:10:00.000Z"
          }
        ]}
      />
    );

    expect(screen.getByText("Build Session Hub MVP")).toBeInTheDocument();
    expect(screen.getByText("running")).toBeInTheDocument();
    expect(screen.getByText(/35%/)).toBeInTheDocument();
  });
});
