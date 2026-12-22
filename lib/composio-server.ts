import { safeFetch } from "./http";
import { parseToolkitPage, toolkitSlug, type ComposioFacts } from "./composio";

// Server-only: reads Composio's toolkit pages. Kept apart from composio.ts so the browser bundle never pulls in node:https.

export async function toolkitFacts(slug: string | undefined): Promise<ComposioFacts | null> {
  if (!slug) return null;
  try {
    const res = await safeFetch(`https://docs.composio.dev/toolkits/${slug}.md`, { timeoutMs: 8000 });
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    return parseToolkitPage(slug, await res.text());
  } catch {
    return null;
  }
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
