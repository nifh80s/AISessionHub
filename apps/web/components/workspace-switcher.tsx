"use client";

import type { WorkspaceSummary } from "@session-hub/shared";

import { cn } from "../lib/utils";

type WorkspaceSwitcherProps = {
  workspaces: WorkspaceSummary[];
  activeWorkspaceId?: string | null;
  onChange: (workspaceId: string) => void;
};

export const WorkspaceSwitcher = ({ workspaces, activeWorkspaceId, onChange }: WorkspaceSwitcherProps) => (
  <div className="space-y-3">
    {workspaces.map((workspace) => (
      <button
        key={workspace.id}
        type="button"
        onClick={() => onChange(workspace.id)}
        className={cn(
          "w-full rounded-3xl border p-4 text-left transition",
          workspace.id === activeWorkspaceId
            ? "border-ember-400 bg-ember-50 shadow-panel"
            : "border-ink-200 bg-white/80 hover:border-ink-400"
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink-950">{workspace.displayName}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.22em] text-ink-500">{workspace.type}</p>
          </div>
          <span className="rounded-full bg-ink-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-600">
            {workspace.role ?? "linked"}
          </span>
        </div>
        <p className="mt-3 line-clamp-2 break-all text-xs text-ink-600">{workspace.rootPath ?? "Virtual workspace"}</p>
      </button>
    ))}
  </div>
);
