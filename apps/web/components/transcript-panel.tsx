import type { Message } from "@session-hub/shared";

export const TranscriptPanel = ({ messages }: { messages: Message[] }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Transcript</p>
      <p className="text-xs text-ink-500">{messages.length} messages</p>
    </div>
    <div className="space-y-3">
      {messages.map((message) => (
        <article key={message.id} className="rounded-3xl border border-ink-200 bg-white/90 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full bg-ink-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-600">
              {message.role}
            </span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-ink-500">
              {new Date(message.createdAt).toLocaleTimeString()}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-800">{message.content}</p>
        </article>
      ))}
    </div>
  </div>
);
