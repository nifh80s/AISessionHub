import { getWorkspaces } from "../../lib/api";

export const dynamic = "force-dynamic";

export default async function WorkspacesPage() {
  const { workspaces } = await getWorkspaces();

  return (
    <main className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Workspaces</p>
        <h2 className="mt-1 text-3xl font-semibold text-ink-950">Filesystem context sources</h2>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {workspaces.map((workspace) => (
          <article key={workspace.id} className="rounded-[30px] border border-ink-200 bg-white/90 p-5 shadow-panel">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-ink-950">{workspace.displayName}</h3>
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-ink-500">{workspace.type}</p>
              </div>
              <span className="rounded-full bg-ink-100 px-3 py-1 text-xs uppercase tracking-[0.18em] text-ink-600">
                {workspace.status}
              </span>
            </div>
            <p className="mt-4 break-all text-sm text-ink-700">{workspace.rootPath ?? "Virtual workspace"}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
