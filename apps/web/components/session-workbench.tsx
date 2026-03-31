"use client";

import type { Context, FileContent, Message, SessionDetail, WorkspaceTreeNode } from "@session-hub/shared";

import { CommandInput } from "./command-input";
import { ContextPanel } from "./context-panel";
import { FileViewer } from "./file-viewer";
import { TranscriptPanel } from "./transcript-panel";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { WorkspaceTree } from "./workspace-tree";

type SessionWorkbenchProps = {
  session: SessionDetail;
  messages: Message[];
  context: Context | null;
  treeNodes: WorkspaceTreeNode[];
  file: FileContent | null;
  onWorkspaceChange: (workspaceId: string) => void;
  onFileSelect: (filePath: string) => void;
  onCommandSubmit: (command: string) => Promise<void> | void;
  selectedWorkspaceId?: string;
  selectedFilePath?: string;
};

export const SessionWorkbench = ({
  session,
  messages,
  context,
  treeNodes,
  file,
  onWorkspaceChange,
  onFileSelect,
  onCommandSubmit,
  selectedWorkspaceId,
  selectedFilePath
}: SessionWorkbenchProps) => (
  <div className="space-y-5">
    <header className="flex flex-col gap-3 rounded-[34px] bg-gradient-to-r from-ink-950 via-ink-800 to-emerald-700 p-7 text-white shadow-panel">
      <p className="text-xs uppercase tracking-[0.3em] text-white/70">Session Workbench</p>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{session.title}</h1>
          <p className="mt-2 max-w-3xl text-sm text-white/80">
            {session.currentTask ?? "No current task"} · {session.source} · {session.status}
          </p>
        </div>
        <div className="text-sm text-white/80">
          <p>Active workspace: {session.workspaces.find((workspace) => workspace.id === selectedWorkspaceId)?.displayName ?? "None"}</p>
          <p>Last activity: {new Date(session.lastActivityAt).toLocaleString()}</p>
        </div>
      </div>
    </header>

    <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)_380px]">
      <aside className="space-y-4 rounded-[30px] border border-ink-200/70 bg-white/80 p-5 shadow-panel">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Workspaces</p>
          <h2 className="mt-1 text-xl font-semibold text-ink-950">Linked Contexts</h2>
        </div>
        <WorkspaceSwitcher
          workspaces={session.workspaces}
          activeWorkspaceId={selectedWorkspaceId}
          onChange={onWorkspaceChange}
        />
      </aside>

      <section className="space-y-4">
        <div className="rounded-[30px] border border-ink-200/70 bg-white/80 p-5 shadow-panel">
          <WorkspaceTree nodes={treeNodes} selectedFilePath={selectedFilePath} onSelect={onFileSelect} />
        </div>
        <FileViewer file={file} />
      </section>

      <aside className="space-y-4">
        <TranscriptPanel messages={messages} />
        <ContextPanel context={context} />
        <div className="rounded-3xl border border-ink-200 bg-white/90 p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Actions</p>
          <div className="mt-4 space-y-3 text-sm text-ink-700">
            <p>Focus: {session.focus ? "Active" : "Background"}</p>
            <p>Controller: {session.controller ?? "unassigned"}</p>
            <p>File: {file?.path ?? "No file open"}</p>
          </div>
        </div>
      </aside>
    </div>

    <section className="rounded-[34px] bg-gradient-to-r from-white/95 to-emerald-50 p-4 shadow-panel">
      <p className="mb-3 text-xs uppercase tracking-[0.24em] text-ink-500">Command Console</p>
      <CommandInput onSubmit={onCommandSubmit} />
    </section>
  </div>
);
