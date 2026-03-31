"use client";

import type { WorkspaceTreeNode } from "@session-hub/shared";

import { cn } from "../lib/utils";

type WorkspaceTreeProps = {
  nodes: WorkspaceTreeNode[];
  selectedFilePath?: string;
  onSelect: (filePath: string) => void;
};

const TreeBranch = ({
  nodes,
  selectedFilePath,
  onSelect,
  depth
}: WorkspaceTreeProps & { depth: number }) => (
  <div className="space-y-1">
    {nodes.map((node) =>
      node.isDirectory ? (
        <div key={node.path} className="space-y-1">
          <div
            className="rounded-2xl px-3 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-ink-500"
            style={{ marginLeft: depth * 12 }}
          >
            {node.name}
          </div>
          {node.children ? (
            <TreeBranch nodes={node.children} selectedFilePath={selectedFilePath} onSelect={onSelect} depth={depth + 1} />
          ) : null}
        </div>
      ) : (
        <button
          key={node.path}
          type="button"
          onClick={() => onSelect(node.path)}
          className={cn(
            "flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm transition",
            node.path === selectedFilePath
              ? "bg-ink-950 text-white"
              : "bg-white/70 text-ink-800 hover:bg-ink-100"
          )}
          style={{ marginLeft: depth * 12 }}
        >
          <span className="truncate">{node.name}</span>
          <span className="ml-3 shrink-0 text-[11px] uppercase tracking-[0.18em] opacity-70">
            {node.language ?? "text"}
          </span>
        </button>
      )
    )}
  </div>
);

export const WorkspaceTree = ({ nodes, selectedFilePath, onSelect }: WorkspaceTreeProps) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Files</p>
      <p className="text-xs text-ink-500">{nodes.length} root nodes</p>
    </div>
    <TreeBranch nodes={nodes} selectedFilePath={selectedFilePath} onSelect={onSelect} depth={0} />
  </div>
);
