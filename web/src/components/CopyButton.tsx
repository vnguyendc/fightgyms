"use client";

import { useState } from "react";

/** Copies text to the clipboard. The textarea beside it still works if the clipboard is unavailable. */
export default function CopyButton({ text, className }: { text: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }
  return (
    <button type="button" onClick={copy} className={className ?? "rounded-md border border-line px-3 py-1.5 text-sm hover:border-accent"}>
      {state === "copied" ? "Copied" : state === "failed" ? "Select the text and copy it" : "Copy code"}
    </button>
  );
}
