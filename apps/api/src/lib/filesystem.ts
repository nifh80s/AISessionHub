import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

import { createTwoFilesPatch } from "diff";

import type { SearchResult, WorkspaceTreeNode } from "@session-hub/shared";

import { normalizePathForApi } from "./common";

type WorkspaceLike = {
  id: string;
  displayName: string;
  rootPath: string | null;
  type: string;
};

const ignoredNames = new Set([".git", "node_modules", ".next", "dist"]);

const sortNodes = (nodes: WorkspaceTreeNode[]) =>
  nodes.sort((left, right) => {
    if (left.isDirectory !== right.isDirectory) {
      return left.isDirectory ? -1 : 1;
    }

    return left.name.localeCompare(right.name);
  });

export const requireWorkspaceRoot = (workspace: WorkspaceLike) => {
  if (!workspace.rootPath || workspace.type === "virtual") {
    throw new Error(`Workspace ${workspace.id} does not have a local root path.`);
  }

  return path.resolve(workspace.rootPath);
};

export const decodeWildcardPath = (wildcardPath: string) =>
  normalizePathForApi(decodeURIComponent(wildcardPath));

export const resolveWorkspacePath = (workspace: WorkspaceLike, relativePath: string) => {
  const rootPath = requireWorkspaceRoot(workspace);
  const normalizedRelativePath = normalizePathForApi(relativePath);
  const absolutePath = path.resolve(rootPath, normalizedRelativePath);
  const relativeToRoot = path.relative(rootPath, absolutePath);

  if (relativeToRoot.startsWith("..") || path.isAbsolute(relativeToRoot)) {
    throw new Error(`Path ${relativePath} escapes workspace root.`);
  }

  return {
    rootPath,
    relativePath: relativeToRoot.replaceAll("\\", "/"),
    absolutePath
  };
};

const detectLanguage = (filePath: string) => {
  const extension = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    ".js": "javascript",
    ".ts": "typescript",
    ".tsx": "tsx",
    ".json": "json",
    ".md": "markdown",
    ".py": "python",
    ".css": "css",
    ".html": "html"
  };

  return map[extension] ?? "plaintext";
};

const isBinaryBuffer = (buffer: Buffer) => buffer.subarray(0, 2048).includes(0);

const buildTree = (absolutePath: string, relativePath: string, depth: number, includeHidden: boolean): WorkspaceTreeNode[] => {
  if (depth < 0) {
    return [];
  }

  const entries = fs.readdirSync(absolutePath, { withFileTypes: true });
  const nodes: WorkspaceTreeNode[] = [];

  for (const entry of entries) {
    if (!includeHidden && entry.name.startsWith(".")) {
      continue;
    }

    if (ignoredNames.has(entry.name)) {
      continue;
    }

    const childAbsolutePath = path.join(absolutePath, entry.name);
    const childRelativePath = normalizePathForApi(path.join(relativePath, entry.name));

    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: childRelativePath,
        isDirectory: true,
        children: buildTree(childAbsolutePath, childRelativePath, depth - 1, includeHidden)
      });
    } else if (entry.isFile()) {
      const stat = fs.statSync(childAbsolutePath);
      nodes.push({
        name: entry.name,
        path: childRelativePath,
        isDirectory: false,
        sizeBytes: stat.size,
        language: detectLanguage(entry.name)
      });
    }
  }

  return sortNodes(nodes);
};

export const readWorkspaceTree = (workspace: WorkspaceLike, options?: { depth?: number; includeHidden?: boolean }) => {
  const rootPath = requireWorkspaceRoot(workspace);
  const depth = options?.depth ?? 4;
  const includeHidden = options?.includeHidden ?? false;

  return buildTree(rootPath, "", depth, includeHidden);
};

export const readWorkspaceFile = (workspace: WorkspaceLike, relativePath: string) => {
  const file = resolveWorkspacePath(workspace, relativePath);
  const stat = fs.statSync(file.absolutePath);
  const buffer = fs.readFileSync(file.absolutePath);
  const isBinary = isBinaryBuffer(buffer);

  return {
    workspaceId: workspace.id,
    path: file.relativePath,
    name: path.basename(file.relativePath),
    language: detectLanguage(file.relativePath),
    sizeBytes: stat.size,
    content: isBinary ? "" : buffer.toString("utf8"),
    isBinary,
    lastModifiedAt: stat.mtime.toISOString()
  };
};

const collectFallbackSearchResults = (
  absolutePath: string,
  relativePath: string,
  query: string,
  results: SearchResult[],
  includeHidden: boolean
) => {
  const entries = fs.readdirSync(absolutePath, { withFileTypes: true });

  for (const entry of entries) {
    if (!includeHidden && entry.name.startsWith(".")) {
      continue;
    }

    if (ignoredNames.has(entry.name)) {
      continue;
    }

    const childAbsolutePath = path.join(absolutePath, entry.name);
    const childRelativePath = normalizePathForApi(path.join(relativePath, entry.name));

    if (entry.isDirectory()) {
      collectFallbackSearchResults(childAbsolutePath, childRelativePath, query, results, includeHidden);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const content = fs.readFileSync(childAbsolutePath, "utf8");
    const lines = content.split(/\r?\n/u);

    lines.forEach((line, index) => {
      const hitIndex = line.toLowerCase().indexOf(query.toLowerCase());
      if (hitIndex === -1) {
        return;
      }

      results.push({
        path: childRelativePath,
        lineNumber: index + 1,
        lineText: line,
        submatches: [
          {
            start: hitIndex,
            end: hitIndex + query.length,
            text: line.slice(hitIndex, hitIndex + query.length)
          }
        ]
      });
    });
  }
};

export const searchWorkspaceFiles = (workspace: WorkspaceLike, query: string) => {
  const rootPath = requireWorkspaceRoot(workspace);

  try {
    const output = execFileSync(
      "rg",
      ["--json", "--line-number", "--with-filename", "--smart-case", query, "."],
      {
        cwd: rootPath,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
      }
    );

    const lines = output.split(/\r?\n/u).filter(Boolean);
    const results: SearchResult[] = [];

    for (const line of lines) {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      if (parsed.type !== "match") {
        continue;
      }

      const data = parsed.data as Record<string, unknown>;
      const submatches = Array.isArray(data.submatches)
        ? data.submatches.map((submatch) => {
            const match = submatch as Record<string, unknown>;
            return {
              start: Number(match.start),
              end: Number(match.end),
              text: String(match.match && (match.match as Record<string, unknown>).text)
            };
          })
        : [];

      results.push({
        path: normalizePathForApi(String((data.path as Record<string, unknown>).text)),
        lineNumber: Number(data.line_number),
        lineText: String((data.lines as Record<string, unknown>).text).trimEnd(),
        submatches
      });
    }

    return results;
  } catch {
    const fallbackResults: SearchResult[] = [];
    collectFallbackSearchResults(rootPath, "", query, fallbackResults, false);
    return fallbackResults;
  }
};

export const readGitDiff = (workspace: WorkspaceLike, relativePath: string) => {
  const { rootPath, relativePath: safePath } = resolveWorkspacePath(workspace, relativePath);

  try {
    const output = execFileSync("git", ["-C", rootPath, "diff", "--", safePath], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });

    return output.trim().length === 0 ? null : output;
  } catch {
    return null;
  }
};

export const createSnapshotDiff = (relativePath: string, previousText: string, currentText: string) => {
  if (previousText === currentText) {
    return "";
  }

  return createTwoFilesPatch(relativePath, relativePath, previousText, currentText, "snapshot", "working tree");
};
