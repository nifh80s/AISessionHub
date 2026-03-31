"use client";

import { useEffect } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Context, FileContent, Message, SessionDetail, WorkspaceTreeNode } from "@session-hub/shared";

import {
  createMessage,
  getSession,
  getSessionContext,
  getSessionMessages,
  getWorkspaceFile,
  getWorkspaceTree,
  sendCommand
} from "../lib/api";
import { queryKeys } from "../lib/query-keys";
import { useSessionHubStore } from "../store/session-hub-store";
import { SessionWorkbench } from "./session-workbench";

type SessionWorkbenchContainerProps = {
  session: SessionDetail;
  initialMessages: Message[];
  initialContext: Context | null;
  initialTreeNodes: WorkspaceTreeNode[];
  initialFile: FileContent | null;
};

export const SessionWorkbenchContainer = ({
  session,
  initialMessages,
  initialContext,
  initialTreeNodes,
  initialFile
}: SessionWorkbenchContainerProps) => {
  const queryClient = useQueryClient();
  const selectedWorkspaceId = useSessionHubStore(
    (state) => state.selectedWorkspaceBySession[session.id] ?? session.activeWorkspaceId ?? session.workspaces[0]?.id
  );
  const selectedFilePath = useSessionHubStore((state) =>
    selectedWorkspaceId ? state.selectedFileByWorkspace[selectedWorkspaceId] : undefined
  );
  const setSelectedWorkspace = useSessionHubStore((state) => state.setSelectedWorkspace);
  const setSelectedFile = useSessionHubStore((state) => state.setSelectedFile);

  useEffect(() => {
    if (selectedWorkspaceId) {
      setSelectedWorkspace(session.id, selectedWorkspaceId);
    }
  }, [selectedWorkspaceId, session.id, setSelectedWorkspace]);

  const sessionQuery = useQuery({
    queryKey: queryKeys.session(session.id),
    queryFn: () => getSession(session.id),
    initialData: {
      session
    }
  });

  const messagesQuery = useQuery({
    queryKey: queryKeys.messages(session.id),
    queryFn: () => getSessionMessages(session.id),
    initialData: {
      messages: initialMessages
    }
  });

  const contextQuery = useQuery({
    queryKey: queryKeys.context(session.id),
    queryFn: () => getSessionContext(session.id),
    initialData: {
      context: initialContext
    }
  });

  const treeQuery = useQuery({
    enabled: Boolean(selectedWorkspaceId),
    queryKey: selectedWorkspaceId ? queryKeys.tree(selectedWorkspaceId) : ["tree", "empty"],
    queryFn: () => getWorkspaceTree(selectedWorkspaceId!),
    initialData:
      selectedWorkspaceId === session.activeWorkspaceId
        ? {
            workspaceId: selectedWorkspaceId!,
            rootPath: session.workspaces.find((workspace) => workspace.id === selectedWorkspaceId)?.rootPath ?? null,
            nodes: initialTreeNodes
          }
        : undefined
  });

  const fileQuery = useQuery({
    enabled: Boolean(selectedWorkspaceId && selectedFilePath),
    queryKey: selectedWorkspaceId && selectedFilePath ? queryKeys.file(selectedWorkspaceId, selectedFilePath) : ["file", "empty"],
    queryFn: () => getWorkspaceFile(selectedWorkspaceId!, selectedFilePath!),
    initialData:
      selectedWorkspaceId === session.activeWorkspaceId && selectedFilePath === initialFile?.path
        ? {
            file: initialFile
          }
        : undefined
  });

  return (
    <SessionWorkbench
      session={sessionQuery.data.session}
      messages={messagesQuery.data.messages}
      context={contextQuery.data.context}
      treeNodes={treeQuery.data?.nodes ?? []}
      file={fileQuery.data?.file ?? null}
      selectedWorkspaceId={selectedWorkspaceId}
      selectedFilePath={selectedFilePath}
      onWorkspaceChange={(workspaceId) => {
        setSelectedWorkspace(session.id, workspaceId);
      }}
      onFileSelect={(filePath) => {
        if (!selectedWorkspaceId) {
          return;
        }

        setSelectedFile(selectedWorkspaceId, filePath);
      }}
      onCommandSubmit={async (command) => {
        await sendCommand(session.id, command);
        await createMessage(session.id, command);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.messages(session.id) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.session(session.id) })
        ]);
      }}
    />
  );
};
