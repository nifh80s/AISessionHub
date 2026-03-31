import { notFound } from "next/navigation";

import { SessionWorkbenchContainer } from "../../../components/session-workbench-container";
import { getSession, getSessionContext, getSessionMessages, getWorkspaceFile, getWorkspaceTree } from "../../../lib/api";

export const dynamic = "force-dynamic";

const findFirstFilePath = (
  nodes: { path: string; isDirectory: boolean; children?: { path: string; isDirectory: boolean; children?: unknown[] }[] }[]
): string | null => {
  for (const node of nodes) {
    if (!node.isDirectory) {
      return node.path;
    }

    if (node.children) {
      const nested = findFirstFilePath(node.children as { path: string; isDirectory: boolean; children?: { path: string; isDirectory: boolean; children?: unknown[] }[] }[]);
      if (nested) {
        return nested;
      }
    }
  }

  return null;
};

export default async function SessionDetailPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;

  try {
    const [{ session }, { messages }, { context }] = await Promise.all([
      getSession(sessionId),
      getSessionMessages(sessionId),
      getSessionContext(sessionId)
    ]);

    const activeWorkspaceId = session.activeWorkspaceId ?? session.workspaces[0]?.id;
    const treePayload = activeWorkspaceId ? await getWorkspaceTree(activeWorkspaceId) : { workspaceId: "", rootPath: null, nodes: [] };
    const defaultFilePath = context?.currentFilePath ?? findFirstFilePath(treePayload.nodes);
    const filePayload =
      activeWorkspaceId && defaultFilePath ? await getWorkspaceFile(activeWorkspaceId, defaultFilePath) : { file: null };

    return (
      <main>
        <SessionWorkbenchContainer
          session={session}
          initialMessages={messages}
          initialContext={context}
          initialTreeNodes={treePayload.nodes}
          initialFile={filePayload.file}
        />
      </main>
    );
  } catch {
    notFound();
  }
}
