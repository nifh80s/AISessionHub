"use client";

import type { StreamEvent } from "@session-hub/shared";
import { create } from "zustand";

type SessionHubStore = {
  selectedWorkspaceBySession: Record<string, string>;
  selectedFileByWorkspace: Record<string, string>;
  recentEvents: StreamEvent[];
  setSelectedWorkspace: (sessionId: string, workspaceId: string) => void;
  setSelectedFile: (workspaceId: string, filePath: string) => void;
  pushEvent: (event: StreamEvent) => void;
};

export const useSessionHubStore = create<SessionHubStore>((set) => ({
  selectedWorkspaceBySession: {},
  selectedFileByWorkspace: {},
  recentEvents: [],
  setSelectedWorkspace: (sessionId, workspaceId) =>
    set((state) => ({
      selectedWorkspaceBySession: {
        ...state.selectedWorkspaceBySession,
        [sessionId]: workspaceId
      }
    })),
  setSelectedFile: (workspaceId, filePath) =>
    set((state) => ({
      selectedFileByWorkspace: {
        ...state.selectedFileByWorkspace,
        [workspaceId]: filePath
      }
    })),
  pushEvent: (event) =>
    set((state) => ({
      recentEvents: [event, ...state.recentEvents].slice(0, 24)
    }))
}));
