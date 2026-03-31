"use client";

import dynamic from "next/dynamic";

import type { FileContent } from "@session-hub/shared";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false
});

export const FileViewer = ({ file }: { file: FileContent | null }) => {
  if (!file) {
    return (
      <div className="flex h-full min-h-[360px] items-center justify-center rounded-[30px] border border-dashed border-ink-300 bg-white/70 p-8 text-center text-ink-500">
        Choose a file from the workspace tree to inspect its full contents.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[30px] border border-ink-200/70 bg-white shadow-panel">
      <div className="flex items-center justify-between border-b border-ink-200 px-5 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">File Viewer</p>
          <h3 className="mt-1 text-lg font-semibold text-ink-950">{file.path}</h3>
        </div>
        <div className="text-right text-xs text-ink-500">
          <p>{file.language ?? "plaintext"}</p>
          <p>{file.sizeBytes} bytes</p>
        </div>
      </div>
      <MonacoEditor
        height="480px"
        language={file.language ?? "plaintext"}
        value={file.content}
        theme="vs-light"
        options={{
          readOnly: true,
          minimap: {
            enabled: false
          },
          fontSize: 13,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          automaticLayout: true
        }}
      />
    </div>
  );
};
