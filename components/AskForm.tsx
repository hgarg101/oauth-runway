"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AskForm({ names, examples }: { names: string[]; examples: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (v: string) => {
    const t = v.trim();
    if (t.length < 2) return;
    router.push(`/new?q=${encodeURIComponent(t)}`);
  };
  return (
    <>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
      >
        <label htmlFor="q" style={{ position: "absolute", left: -9999 }}>
          App name or website
        </label>
        <input
          id="q"
          list="toolkits"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="App name or website, for example Typeform or figma.com"
          autoComplete="off"
          maxLength={200}
        />
        <datalist id="toolkits">
          {names.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <button className="btn" type="submit" disabled={q.trim().length < 2}>
          Get the guide
        </button>
      </form>
      <p className="hint">
        Not in the library? An agent researches it live, in about 3 minutes. Try{" "}
        {examples.map((x, i) => (
          <span key={x}>
            <button type="button" onClick={() => go(x)}>
              {x}
            </button>
            {i < examples.length - 1 ? ", " : "."}
          </span>
        ))}
      </p>
    </>
  );
}
