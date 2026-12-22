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
      const fail = (text: string) => {
        setEvents((e) => [...e, { type: "error", text }]);
        setState("error");
      };
      const finish = (to: string) => {
        setState("done");
        setTimeout(() => router.push(to), 900);
      };
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query: q, force }),
        });
        const start = (await res.json().catch(() => ({}))) as { id?: string; existing?: string; name?: string; error?: string };
        if (start.existing) {
          setEvents([{ type: "status", text: `A guide for ${start.name} is already in the library.` }]);
          return finish(`/g/${start.existing}`);
        }
        if (!res.ok || !start.id) return fail(start.error ?? `The server answered ${res.status}.`);

        // Poll for new events. A few failed polls in a row are tolerated; the run continues on the server.
        let from = 0;
        let misses = 0;
        while (Date.now() - t0 < 330_000) {
          await new Promise((r) => setTimeout(r, 2000));
          let j: { events?: Ev[]; next?: number; state?: string; error?: string } | null = null;
          let status = 0;
          try {
            const r = await fetch(`/api/generate?id=${start.id}&from=${from}`, { cache: "no-store" });
            status = r.status;
            j = await r.json();
          } catch {}
          // A 404 means another server instance answered and does not know this run. The run is still going on the
          // first instance, and later polls reach it again, so keep polling. Give up only after about 2.5 minutes of misses.
          if (status === 404 || !j || !j.events) {
            if (++misses > 70) return fail("The server lost this run. Please try again.");
            continue;
          }
          misses = 0;
          from = j.next ?? from + j.events.length;
          let to = "";
          for (const ev of j.events) {
            if (ev.type === "done" && ev.slug) {
              if (ev.guide) {
                try {
                  sessionStorage.setItem("runway:live", JSON.stringify(ev.guide));
                } catch {}
                ev.guide = true;
                to = "/live";
              } else to = `/g/${ev.slug}`;
            }
          }
          if (j.events.length) setEvents((e) => [...e, ...j!.events!]);
          if (to) return finish(to);
          if (j.state === "error") return setState("error");
        }
        fail("The run passed its time limit. Please try again.");
      } catch {
        fail("The network connection failed. Check it and try again.");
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
