import { getGuide } from "@/lib/store";
import { guideToMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

// GET /api/guides/gmail        -> JSON (for agents and scripts)
// GET /api/guides/gmail?format=md -> Markdown
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const guide = await getGuide(slug);
  if (!guide) return Response.json({ error: "No guide with this slug." }, { status: 404 });
  const url = new URL(req.url);
  if (url.searchParams.get("format") === "md") {
    return new Response(guideToMarkdown(guide, url.origin), {
      headers: { "content-type": "text/markdown; charset=utf-8" },
    });
  }
  return Response.json(guide);
}
