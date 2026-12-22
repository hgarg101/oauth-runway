// Diagnostic: a plain stream, one line per second. It tells a transport problem apart from an agent problem.
export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secs = Math.min(240, Number(new URL(req.url).searchParams.get("s")) || 120);
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      for (let i = 1; i <= secs; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        try {
          c.enqueue(enc.encode(`data: ${i}\n\n`));
        } catch {
          return;
        }
      }
      c.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" } });
}
