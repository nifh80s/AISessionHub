import type { SessionListItem } from "@session-hub/shared";

import { SessionCard } from "./session-card";

export const SessionList = ({ sessions }: { sessions: SessionListItem[] }) => (
  <div className="space-y-4">
    <div className="flex items-end justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.26em] text-ink-500">Sessions</p>
        <h2 className="text-3xl font-semibold text-ink-950">Live Workstreams</h2>
      </div>
      <p className="text-sm text-ink-600">{sessions.length} active records</p>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {sessions.map((session) => (
        <SessionCard key={session.id} session={session} />
      ))}
    </div>
  </div>
);
