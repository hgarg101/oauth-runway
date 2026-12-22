import https from "node:https";
import zlib from "node:zlib";

// A plain HTTPS client for every outgoing request the agent makes.
//
// Why not fetch(): on Vercel, a fetch() that hit its AbortSignal timeout ended the whole server process a moment
// later, with no error we could catch. Provider pages that answer slowly from a data-centre address triggered it,
// so live runs were cut about 12 s after a page open. This client times out with a normal rejected promise,
// never follows redirects, and stops reading at `maxBytes`.

export interface SafeInit {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxBytes?: number;
}

export function safeFetch(url: string | URL, init: SafeInit = {}): Promise<Response> {
  const u = new URL(String(url));
  const method = (init.method || "GET").toUpperCase();
  const timeoutMs = init.timeoutMs ?? 12_000;
  const maxBytes = init.maxBytes ?? 1_500_000;
  return new Promise<Response>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const headers: Record<string, string> = { "accept-encoding": "gzip, br, deflate", ...(init.headers ?? {}) };
    if (init.body != null) headers["content-length"] = String(Buffer.byteLength(init.body));
    const req = https.request(
      { protocol: "https:", hostname: u.hostname, port: 443, path: u.pathname + u.search, method, headers, agent: false },
      (res) => {
        const enc = String(res.headers["content-encoding"] || "").toLowerCase();
        const body: NodeJS.ReadableStream =
          enc === "gzip" ? res.pipe(zlib.createGunzip()) : enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : enc === "deflate" ? res.pipe(zlib.createInflate()) : res;
        const chunks: Buffer[] = [];
        let n = 0;
        const done = () =>
          finish(() => {
            const h = new Headers();
            for (const [k, v] of Object.entries(res.headers)) {
              if (v == null || k === "content-encoding" || k === "content-length" || k === "transfer-encoding") continue;
              try {
                h.set(k, Array.isArray(v) ? v.join(", ") : String(v));
              } catch {}
            }
            const status = res.statusCode || 502;
            const empty = method === "HEAD" || status === 204 || status === 205 || status === 304 || status < 200;
            try {
              resolve(new Response(empty ? null : Buffer.concat(chunks), { status: status < 200 ? 502 : status, headers: h }));
            } catch (e) {
              reject(e);
            }
            req.destroy();
          });
        body.on("data", (c: Buffer) => {
          if (settled) return;
          chunks.push(c);
          n += c.length;
          if (n >= maxBytes) done();
        });
        body.on("end", done);
        body.on("error", () => done()); // a broken or cut body: keep what arrived
        res.on("error", () => done());
      },
    );
    const timer = setTimeout(() => {
      finish(() => reject(new Error(`timed out after ${Math.round(timeoutMs / 1000)} s`)));
      req.destroy();
    }, timeoutMs);
    req.on("error", (e) => finish(() => reject(e)));
    if (init.body != null) req.write(init.body);
    req.end();
  });
}
