import type { Context } from "@session-hub/shared";

export const ContextPanel = ({ context }: { context: Context | null }) => (
  <div className="rounded-3xl border border-ink-200 bg-white/90 p-5">
    <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Context</p>
    {context ? (
      <div className="mt-4 space-y-3 text-sm text-ink-700">
        <div>
          <p className="font-semibold text-ink-950">{context.currentFilePath ?? "No file selected"}</p>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-500">
            {context.currentSymbol ?? "No symbol"} {context.lineStart && context.lineEnd ? `· ${context.lineStart}-${context.lineEnd}` : ""}
          </p>
        </div>
        <pre className="overflow-auto rounded-2xl bg-ink-50 p-3 text-xs leading-6 text-ink-800">
          {context.snippet ?? "No snippet available."}
        </pre>
      </div>
    ) : (
      <p className="mt-4 text-sm text-ink-600">No current context has been published for this session yet.</p>
    )}
  </div>
);
