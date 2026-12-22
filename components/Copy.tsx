"use client";
import { useState } from "react";

/** A value that must match character for character, with a copy button. */
export function CopyValue({ value, label }: { value: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <span className="copyval">
      <code className="in">{value}</code>
      <button
        type="button"
        className="copybtn"
        aria-label={`Copy ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setOk(true);
            setTimeout(() => setOk(false), 1500);
          } catch {}
        }}
      >
        {ok ? "✓ Copied" : "Copy"}
      </button>
    </span>
  );
}

export function CopyBlock({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="copyblock">
      <pre>{text}</pre>
      <button
        type="button"
        className="copybtn"
        aria-label={`Copy ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setOk(true);
            setTimeout(() => setOk(false), 1500);
          } catch {}
        }}
      >
        {ok ? "✓ Copied" : "Copy"}
      </button>
    </div>
  );
}
