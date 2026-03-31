import type { SessionListItem } from "@session-hub/shared";

import { cn } from "../lib/utils";

export const SessionCard = ({ session }: { session: SessionListItem }) => (
  <a
    href={`/sessions/${session.id}`}
    className="group rounded-3xl border border-ink-200/80 bg-white/90 p-5 shadow-panel transition hover:-translate-y-0.5 hover:border-ember-400/60"
  >
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{session.source}</p>
        <h3 className="text-lg font-semibold text-ink-950">{session.title}</h3>
        <p className="text-sm text-ink-600">{session.currentTask ?? "No current task"}</p>
      </div>
      <span
        className={cn(
          "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em]",
          session.status === "running" && "bg-emerald-100 text-emerald-700",
          session.status === "waiting" && "bg-amber-100 text-amber-700",
          session.status === "done" && "bg-sky-100 text-sky-700",
          session.status === "error" && "bg-rose-100 text-rose-700",
          session.status === "idle" && "bg-slate-100 text-slate-700"
        )}
      >
        {session.status}
      </span>
    </div>

    <div className="mt-5 space-y-2">
      <div className="flex items-center justify-between text-sm text-ink-600">
        <span>{session.focus ? "Focused" : "Background"}</span>
        <span>{Math.round((session.progress ?? 0) * 100)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-ember-500 to-ink-500 transition-all"
          style={{
            width: `${Math.round((session.progress ?? 0) * 100)}%`
          }}
        />
      </div>
      <p className="text-xs uppercase tracking-[0.18em] text-ink-500">
        Active at {new Date(session.lastActivityAt).toLocaleString()}
      </p>
    </div>
  </a>
);
