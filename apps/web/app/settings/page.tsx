export default function SettingsPage() {
  return (
    <main className="rounded-[30px] border border-ink-200 bg-white/90 p-6 shadow-panel">
      <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Settings</p>
      <h2 className="mt-2 text-2xl font-semibold text-ink-950">Local-first defaults</h2>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-ink-700">
        Configure the API base URL with <code className="rounded bg-ink-100 px-2 py-1">NEXT_PUBLIC_API_BASE_URL</code> when
        the web app and API do not run on their default local ports.
      </p>
    </main>
  );
}
