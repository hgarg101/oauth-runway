import { provider, runGuideAgent, type AgentEvent } from "@/lib/agent";
import { findGuide, saveGuide } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 300;

// A late network error in a background socket must not end the process while a run is streaming.
const live = new Set<(e: AgentEvent) => void>();
const g = globalThis as { __runwayGuard?: boolean };
if (!g.__runwayGuard) {
  g.__runwayGuard = true;
  process.on("unhandledRejection", (e) => console.error("unhandledRejection", e));
  process.on("uncaughtException", (e) => console.error("uncaughtException", e));
  for (const sig of ["SIGTERM", "SIGINT"] as const) {
    process.on(sig, () => {
      for (const f of live) f({ type: "error", text: `The host stopped the server (${sig}) before the run ended. Please try again.` });
    });
  }
}
export const dynamic = "force-dynamic";

// A small in-memory brake so a public demo link cannot run up the model bill.
// It is per server instance. A real product would use a shared counter.
const runs: number[] = [];
const PER_HOUR = Number(process.env.LIVE_RUNS_PER_HOUR || 20);

export async function POST(req: Request) {
  const { query, force } = (await req.json().catch(() => ({}))) as { query?: string; force?: boolean };
  const q = (query ?? "").trim().slice(0, 200);
  if (q.length < 2) return Response.json({ error: "Type an app name or website." }, { status: 400 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const send = (e: AgentEvent) => {
        if (!open) return;
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          open = false;
        }
      };
      try {
        if (!force) {
          const hit = await findGuide(q);
          if (hit) {
            send({ type: "status", text: `A guide for ${hit.name} is already in the library.` });
            send({ type: "done", slug: hit.slug });
            return;
          }
        }
        if (!provider()) {
          send({ type: "error", text: "Live generation is off: the server has no MISTRAL_API_KEY or ANTHROPIC_API_KEY. The library guides still work." });
          return;
        }
        const now = Date.now();
        while (runs.length && now - runs[0] > 3_600_000) runs.shift();
        if (runs.length >= PER_HOUR) {
          send({ type: "error", text: "The demo reached its hourly limit for live runs. Please try again later." });
          return;
        }
        runs.push(now);
        const beat = setInterval(() => {
          if (!open) return;
          try {
            controller.enqueue(enc.encode(`: keep-alive ${Math.round((Date.now() - now) / 1000)}s rss=${Math.round(process.memoryUsage().rss / 1e6)}MB\n\n`));
          } catch {
            // The client left. Stop writing; an uncaught error here would end the process for every run on it.
            open = false;
          }
        }, 15000);
        live.add(send);
        try {
          const guide = await runGuideAgent(q, send);
          if (guide) {
            await saveGuide(guide);
            // On Vercel without a Blob store the file lands in one instance's /tmp and the next request cannot see it.
            // Then the guide travels in the event and the browser shows it from the tab.
            const shared = !process.env.VERCEL || Boolean(process.env.BLOB_READ_WRITE_TOKEN);
            send(shared ? { type: "done", slug: guide.slug } : { type: "done", slug: guide.slug, guide });
          }
        } finally {
          live.delete(send);
          clearInterval(beat);
        }
      } catch (e) {
        send({ type: "error", text: `Server error: ${e instanceof Error ? e.message : String(e)}` });
      } finally {
        open = false;
        try {
          controller.close();
        } catch {}
      }
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
