import { getSessions, getWorkspaces } from "../lib/api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [sessionsData, workspacesData] = await Promise.all([getSessions(), getWorkspaces()]);
  const liveSessions = sessionsData.sessions.slice(0, 4);

  return (
    <main className="space-y-8">
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_420px]">
        <div className="rounded-[34px] bg-gradient-to-br from-ink-950 via-ink-800 to-emerald-700 p-8 text-white shadow-panel">
          <p className="text-xs uppercase tracking-[0.3em] text-white/70">Overview</p>
          <h2 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight">
            Browse transcripts, inspect full files, switch workspaces, and steer AI sessions in one place.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/78">
            Session Hub keeps the browser as the main control surface while preserving a clean session-to-workspace model,
            local filesystem access, and event-driven realtime updates.
          </p>
        </div>
        <div className="grid gap-4">
          {[
            { label: "Sessions", value: sessionsData.sessions.length },
            { label: "Workspaces", value: workspacesData.workspaces.length },
            { label: "Focused", value: sessionsData.sessions.filter((session) => session.focus).length }
          ].map((metric) => (
            <article key={metric.label} className="rounded-[30px] border border-ink-200/70 bg-white/90 p-5 shadow-panel">
              <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{metric.label}</p>
              <p className="mt-3 text-4xl font-semibold text-ink-950">{metric.value}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Recent Sessions</p>
          <h2 className="mt-1 text-2xl font-semibold text-ink-950">What the hub is working on</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {liveSessions.map((session) => (
            <a
              key={session.id}
              href={`/sessions/${session.id}`}
              className="rounded-[30px] border border-ink-200 bg-white/90 p-5 shadow-panel transition hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-ink-950">{session.title}</h3>
                <span className="rounded-full bg-ink-100 px-3 py-1 text-xs uppercase tracking-[0.22em] text-ink-600">
                  {session.status}
                </span>
              </div>
              <p className="mt-3 text-sm text-ink-600">{session.currentTask ?? "No current task"}</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
