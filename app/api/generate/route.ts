import { after } from "next/server";
import { provider, runGuideAgent, type AgentEvent } from "@/lib/agent";
import { findGuide, saveGuide } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

// Live runs are jobs, not one long stream.
// POST starts a run and returns its id at once. The run continues after the response (after()).
// GET returns the events since `from`. The page polls every 2 seconds.
// Why: on Vercel a 2-minute event stream stalled or closed in about half the test runs. Short requests do not.
// Jobs live in this server instance's memory. When Vercel routes a poll to another instance, GET answers 404;
// the page keeps polling, and later polls reach the first instance again (seen in tests: 19 misses, then done).
// Shared storage would remove the misses.

interface Job {
  events: AgentEvent[];
  state: "run" | "done" | "error";
  startedAt: number;
}

const g = globalThis as { __runwayJobs?: Map<string, Job>; __runwayGuard?: boolean };
const jobs = (g.__runwayJobs ??= new Map<string, Job>());
if (!g.__runwayGuard) {
  g.__runwayGuard = true;
  process.on("unhandledRejection", (e) => console.error("unhandledRejection", e));
  process.on("uncaughtException", (e) => console.error("uncaughtException", e));
}

// A small in-memory brake so a public demo link cannot run up the model bill.
// It is per server instance. A real product would use a shared counter.
const runs: number[] = [];
const PER_HOUR = Number(process.env.LIVE_RUNS_PER_HOUR || 20);

export async function POST(req: Request) {
  const { query, force } = (await req.json().catch(() => ({}))) as { query?: string; force?: boolean };
  const q = (query ?? "").trim().slice(0, 200);
  if (q.length < 2) return Response.json({ error: "Type an app name or website." }, { status: 400 });

  if (!force) {
    const hit = await findGuide(q);
    if (hit) return Response.json({ existing: hit.slug, name: hit.name });
  }
  if (!provider()) {
    return Response.json(
      { error: "Live generation is off: the server has no MISTRAL_API_KEY or ANTHROPIC_API_KEY. The library guides still work." },
      { status: 503 },
    );
  }
  const now = Date.now();
  while (runs.length && now - runs[0] > 3_600_000) runs.shift();
  if (runs.length >= PER_HOUR) {
    return Response.json({ error: "The demo reached its hourly limit for live runs. Please try again later." }, { status: 429 });
  }
  runs.push(now);
  for (const [k, j] of jobs) if (now - j.startedAt > 900_000) jobs.delete(k);

  const id = crypto.randomUUID();
  const job: Job = { events: [], state: "run", startedAt: now };
  jobs.set(id, job);
  const send = (e: AgentEvent) => {
    job.events.push(e);
    if (e.type === "done") job.state = "done";
    if (e.type === "error") job.state = "error";
  };

  after(async () => {
    try {
      const guide = await runGuideAgent(q, send);
      if (guide) {
        await saveGuide(guide);
        // On Vercel without a Blob store the file lands in one instance's /tmp and the next request may not see it.
        // Then the guide travels in the event and the browser shows it from the tab.
        const shared = !process.env.VERCEL || Boolean(process.env.BLOB_READ_WRITE_TOKEN);
        send(shared ? { type: "done", slug: guide.slug } : { type: "done", slug: guide.slug, guide });
      } else if (job.state === "run") {
        send({ type: "error", text: "The run ended without a guide. Please try again." });
      }
    } catch (e) {
      send({ type: "error", text: `Server error: ${e instanceof Error ? e.message : String(e)}` });
    }
  });

  return Response.json({ id });
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const job = jobs.get(u.searchParams.get("id") ?? "");
  if (!job) return Response.json({ error: "This run is no longer on the server. Please try again." }, { status: 404 });
  const from = Math.max(0, Number(u.searchParams.get("from")) || 0);
  return Response.json(
    { events: job.events.slice(from), next: job.events.length, state: job.state, secs: Math.round((Date.now() - job.startedAt) / 1000) },
    { headers: { "cache-control": "no-store" } },
  );
}
