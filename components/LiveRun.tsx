"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Ev = { type: string; text?: string; query?: string; url?: string; request?: string; result?: string; what?: string; slug?: string; guide?: unknown };

export function LiveRun() {
  const params = useSearchParams();
  const router = useRouter();
  const q = (params.get("q") ?? "").trim();
  const force = params.get("force") === "1";
  const [events, setEvents] = useState<Ev[]>([]);
  const [state, setState] = useState<"run" | "done" | "error" | "empty">(q ? "run" : "empty");
  const [secs, setSecs] = useState(0);
  const started = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q || started.current) return;
    started.current = true;
    const t0 = Date.now();
    const tick = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 1000);
    (async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query: q, force }),
        });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          setEvents((e) => [...e, { type: "error", text: j.error ?? `The server answered ${res.status}.` }]);
          setState("error");
          return;
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        let finished = false;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const parts = buf.split("\n\n");
          buf = parts.pop() ?? "";
          for (const part of parts) {
            const line = part.split("\n").find((l) => l.startsWith("data: "));
            if (!line) continue;
            const ev = JSON.parse(line.slice(6)) as Ev;
            const unsaved = Boolean(ev.guide);
            if (unsaved) {
              try {
                sessionStorage.setItem("runway:live", JSON.stringify(ev.guide));
              } catch {}
              ev.guide = true;
            }
            setEvents((e) => [...e, ev]);
            if (ev.type === "done" && ev.slug) {
              finished = true;
              setState("done");
              const to = unsaved ? "/live" : `/g/${ev.slug}`;
              setTimeout(() => router.push(to), 900);
            }
            if (ev.type === "error") {
              finished = true;
              setState("error");
            }
          }
        }
        if (!finished) {
          setEvents((e) => [...e, { type: "error", text: "The connection closed before the guide was ready. Please try again." }]);
          setState("error");
        }
      } catch {
        setEvents((e) => [...e, { type: "error", text: "The network connection failed. Check it and try again." }]);
        setState("error");
      } finally {
        clearInterval(tick);
      }
    })();
  }, [q, force, router]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [events]);

  if (state === "empty") {
    return (
      <>
        <h1>Which app?</h1>
        <p className="muted" style={{ marginTop: 16 }}>
          Go back and type an app name or website.
        </p>
        <p style={{ marginTop: 24 }}>
          <Link className="btn" href="/">
            Open the library
          </Link>
        </p>
      </>
    );
  }

  const n = (t: string) => events.filter((e) => e.type === t).length;
  return (
    <>
      <p className="crumb">
        <Link href="/">Library</Link> / Live run
      </p>
      <h1 style={{ marginTop: 12 }}>
        {state === "done" ? "Guide ready" : state === "error" ? "The run stopped" : `Researching ${q}`}
      </h1>
      <p className="muted" style={{ marginTop: 12 }}>
        {state === "run"
          ? "An agent reads the provider's docs, probes its public OAuth endpoints, then writes the guide. This takes about 3 minutes. Keep this tab open."
          : state === "done"
            ? "Opening the guide…"
            : "Nothing was saved. You can try again."}
      </p>
      <div className="counts" aria-live="polite">
        {state === "run" ? (
          <span className="chip plain">
            <span className="pulse" aria-hidden="true" /> {secs} s
          </span>
        ) : null}
        <span className="chip plain">{n("search")} searches</span>
        <span className="chip plain">{n("fetch")} pages opened</span>
        <span className="chip plain">{n("probe")} probes</span>
      </div>
      <div className="log" ref={box} role="log" aria-label="Agent activity">
        {events.length === 0 ? <div className="v dim">Connecting to the agent…</div> : null}
        {events.map((e, i) => (
          <div className="row" key={i}>
            <span className={`k ${e.type}`}>{e.type === "note" ? "thinks" : e.type}</span>
            <span className="v">
              {e.type === "search" ? e.query : null}
              {e.type === "fetch" ? e.url : null}
              {e.type === "probe" ? (
                <>
                  {e.request}
                  {"\n"}
                  <span className="dim">→ {e.result?.slice(0, 300)}</span>
                </>
              ) : null}
              {["status", "note", "audit", "error"].includes(e.type) ? e.text : null}
              {e.type === "done" ? (e.guide ? "Guide ready. Opening it in this tab." : `Saved as /g/${e.slug}`) : null}
            </span>
          </div>
        ))}
      </div>
      {state === "error" ? (
        <p style={{ marginTop: 24, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a className="btn" href={`/new?q=${encodeURIComponent(q)}&force=1`}>
            Try again
          </a>
          <Link className="btn-ghost" href="/">
            Back to the library
          </Link>
        </p>
      ) : null}
    </>
  );
}
