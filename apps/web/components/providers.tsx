"use client";

import { useEffect, useState } from "react";

import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { eventTypes, streamEventSchema } from "@session-hub/shared";

import { createEventSource } from "../lib/api";
import { queryKeys } from "../lib/query-keys";
import { useSessionHubStore } from "../store/session-hub-store";

const StreamBridge = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const source = createEventSource();
    const unsubs = eventTypes.map((eventType) => {
      const handler = (event: Event) => {
        const message = event as MessageEvent<string>;
        const parsed = streamEventSchema.parse(JSON.parse(message.data));
        useSessionHubStore.getState().pushEvent(parsed);

        queryClient.invalidateQueries({
          queryKey: queryKeys.sessions
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.workspaces
        });

        if (parsed.sessionId) {
          queryClient.invalidateQueries({
            queryKey: queryKeys.session(parsed.sessionId)
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.messages(parsed.sessionId)
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.context(parsed.sessionId)
          });
        }

        if (parsed.workspaceId) {
          queryClient.invalidateQueries({
            queryKey: queryKeys.workspace(parsed.workspaceId)
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.tree(parsed.workspaceId)
          });
        }
      };

      source.addEventListener(eventType, handler);
      return () => source.removeEventListener(eventType, handler);
    });

    return () => {
      unsubs.forEach((unsubscribe) => unsubscribe());
      source.close();
    };
  }, [queryClient]);

  return null;
};

export const Providers = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 3000,
            refetchOnWindowFocus: false
          }
        }
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <StreamBridge />
      {children}
    </QueryClientProvider>
  );
};
