"use client";

import { useState } from "react";

type CommandInputProps = {
  onSubmit: (command: string) => Promise<void> | void;
};

export const CommandInput = ({ onSubmit }: CommandInputProps) => {
  const [value, setValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(trimmed);
      setValue("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="flex items-center gap-3 rounded-[28px] border border-ink-200/80 bg-white/95 p-3 shadow-panel"
    >
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Send a command to this session"
        className="flex-1 rounded-2xl border border-transparent bg-ink-50 px-4 py-3 font-mono text-sm text-ink-900 outline-none transition focus:border-ember-400 focus:bg-white"
      />
      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-2xl bg-ink-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Send
      </button>
    </form>
  );
};
