export default function CommandsPage() {
  return (
    <main className="rounded-[30px] border border-ink-200 bg-white/90 p-6 shadow-panel">
      <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Commands</p>
      <h2 className="mt-2 text-2xl font-semibold text-ink-950">Command Center</h2>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-ink-700">
        The MVP routes commands through each session detail page. This standalone page is reserved for future cross-session
        command queues and adapter orchestration.
      </p>
    </main>
  );
}
