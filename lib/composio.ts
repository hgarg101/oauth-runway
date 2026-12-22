// Facts read from Composio's own toolkit page (docs.composio.dev/toolkits/<slug>.md).
// The page states the auth schemes, whether a Composio-managed OAuth app exists, and the redirect URI
// Composio tells you to register. The server reads it; the model does not get to guess it.

export interface ComposioFacts {
  slug: string;
  url: string;
  authSchemes: string[]; // e.g. ["OAUTH2", "API_KEY"]
  managed: "yes" | "no" | "n/a"; // n/a = the toolkit has no OAuth scheme
  redirectUri: string | null; // the URI the toolkit page tells you to register, when it gives one
  checkedAt: string;
}

export const REDIRECT_CURRENT = "https://backend.composio.dev/api/v3/toolkits/auth/callback";
export const REDIRECT_LEGACY = "https://backend.composio.dev/api/v1/auth-apps/add";

export const toolkitSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

export function parseToolkitPage(slug: string, md: string): ComposioFacts | null {
  const auth = md.match(/\*\*Auth:\*\*\s*([^\n]+)/);
  if (!auth) return null;
  const m = md.match(/\*\*Composio-managed OAuth available\?\*\*\s*([^\n]+)/);
  const v = (m?.[1] ?? "").trim().toLowerCase();
  const uri = md.match(/https:\/\/backend\.composio\.dev\/api\/v\d[^\s`)"']*/);
  return {
    slug,
    url: `https://docs.composio.dev/toolkits/${slug}`,
    authSchemes: auth[1].split(",").map((s) => s.trim()).filter(Boolean),
    managed: v.startsWith("yes") ? "yes" : v.startsWith("no") ? "no" : "n/a",
    redirectUri: uri ? uri[0] : null,
    checkedAt: new Date().toISOString().slice(0, 10),
  };
}

export async function toolkitFacts(slug: string | undefined): Promise<ComposioFacts | null> {
  if (!slug) return null;
  try {
    const res = await fetch(`https://docs.composio.dev/toolkits/${slug}.md`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    return parseToolkitPage(slug, await res.text());
  } catch {
    return null;
  }
}

export const hasOAuth = (f: ComposioFacts) => f.authSchemes.some((s) => /OAUTH/i.test(s));

/** One paragraph for the agent, so its guide starts from Composio's answer. */
export function factsForPrompt(f: ComposioFacts | null): string {
  if (!f) return "Composio context: no toolkit page was found for this name. Do not claim anything about Composio support.";
  return [
    `Composio context (read by the server from ${f.url}, cite it as an official source if you use it):`,
    `- Auth schemes on Composio: ${f.authSchemes.join(", ")}.`,
    `- Composio-managed OAuth app: ${f.managed === "yes" ? "yes. A developer can connect users with no provider setup. Your guide is for the developer who still wants their own app (consent-screen name, extra scopes, own rate limit)." : f.managed === "no" ? "no. The developer must register their own app. This guide is required." : "not applicable. This toolkit has no OAuth scheme."}`,
    hasOAuth(f)
      ? `- Redirect URI to register with the provider: ${f.redirectUri ?? REDIRECT_CURRENT}.`
      : `- This app has NO OAuth app to register on Composio. Start the verdict with "No OAuth app needed:". Write the phases for getting the ${f.authSchemes.join(" or ")} credential. Do not invent an OAuth review.`,
  ].join("\n");
}

/** Find the toolkit page for a typed name or URL: the whole name first, then each word ("Microsoft Outlook" -> outlook). */
export async function resolveFacts(text: string, known?: string): Promise<ComposioFacts | null> {
  const bare = text
    .replace(/\(.*?\)/g, " ")
    .replace(/^https?:\/\/(www\.)?/i, "")
    .split(/[/?#]/)[0]
    .replace(/\.(com|io|dev|app|co|net|org|ai)$/i, "");
  const words = bare.split(/[^a-z0-9]+/i).filter((w) => w.length > 2).reverse();
  const tries = [...new Set([known, toolkitSlug(bare), ...words.map(toolkitSlug)].filter(Boolean))] as string[];
  for (const t of tries.slice(0, 4)) {
    const f = await toolkitFacts(t);
    if (f) return f;
  }
  return null;
}
