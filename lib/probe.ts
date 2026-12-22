import dns from "node:dns/promises";
import net from "node:net";

// A safe, read-only HTTP probe. The live agent uses it to test what a provider
// really answers, with no login and no secrets. It is the only "tested" evidence
// the agent can create, and the server keeps the log, so results cannot be made up.

export interface ProbeResult {
  id: string;
  what: string;
  request: string;
  result: string;
  observedAt: string;
}

function isPrivate(ip: string): boolean {
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    return l === "::1" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("::ffff:");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

/**
 * Read at most `max` bytes of a response as text, then close it.
 * `res.text()` reads the whole body first. On a fast server network a large file can fill memory in seconds.
 */
export async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let out = "";
  let n = 0;
  try {
    while (n < max) {
      const { value, done } = await reader.read();
      if (done) break;
      n += value.byteLength;
      out += dec.decode(value, { stream: true });
    }
  } finally {
    try {
      await reader.cancel();
    } catch {}
  }
  return out;
}

/** Throws a short reason when a URL must not be requested from the server. */
export async function assertPublicHttps(raw: string): Promise<URL> {
  const u = new URL(raw);
  if (u.protocol !== "https:") throw new Error("only https URLs are allowed");
  if (u.port && u.port !== "443") throw new Error("only port 443 is allowed");
  if (u.username || u.password) throw new Error("URLs with credentials are not allowed");
  const addrs = await dns.lookup(u.hostname, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivate(a.address))) throw new Error("host resolves to a private or local address");
  return u;
}

export async function runProbe(
  id: string,
  input: { what: string; method: string; url: string; body?: string; contentType?: string },
): Promise<ProbeResult> {
  const method = ["GET", "HEAD", "POST"].includes(input.method) ? input.method : "GET";
  const base = { id, what: input.what, request: `${method} ${input.url}`, observedAt: new Date().toISOString() };
  try {
    const u = new URL(input.url);
    if (u.protocol !== "https:") return { ...base, result: "Refused: only https URLs are probed." };
    if (u.port && u.port !== "443") return { ...base, result: "Refused: only port 443 is probed." };
    if (u.username || u.password) return { ...base, result: "Refused: URLs with credentials are not probed." };
    const addrs = await dns.lookup(u.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivate(a.address))) {
      return { ...base, result: "Refused: host resolves to a private or local address." };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch(u, {
      cache: "no-store",
      method,
      redirect: "manual", // we want to see the redirect, not follow it
      signal: ctrl.signal,
      headers: {
        "user-agent": "oauth-runway-probe/0.1 (read-only setup research)",
        accept: "application/json, text/html;q=0.8, */*;q=0.5",
        ...(method === "POST" ? { "content-type": input.contentType || "application/x-www-form-urlencoded" } : {}),
      },
      body: method === "POST" ? (input.body ?? "").slice(0, 2000) : undefined,
    });
    let text = "";
    if (method !== "HEAD") {
      text = (await readCapped(res, 60_000)).slice(0, 6000);
    }
    clearTimeout(timer);
    const loc = res.headers.get("location");
    const ct = res.headers.get("content-type") || "";
    const www = res.headers.get("www-authenticate");
    let body = text.replace(/\s+/g, " ").trim();
    if (ct.includes("html")) {
      const title = /<title[^>]*>([^<]{0,160})/i.exec(text)?.[1]?.trim();
      body = `HTML page${title ? `, title "${title}"` : ""}`;
    } else if (body.length > 1400) {
      body = body.slice(0, 1400) + " …(cut)";
    }
    const parts = [`HTTP ${res.status}`];
    if (loc) parts.push(`redirects to ${loc.slice(0, 300)}`);
    if (www) parts.push(`WWW-Authenticate: ${www.slice(0, 200)}`);
    if (ct) parts.push(`type ${ct.split(";")[0]}`);
    if (body) parts.push(`body: ${body}`);
    return { ...base, result: parts.join(" | ") };
  } catch (e) {
    const msg = e instanceof Error ? (e.name === "AbortError" ? "timed out after 9 s" : e.message) : String(e);
    return { ...base, result: `No answer: ${msg}` };
  }
}
