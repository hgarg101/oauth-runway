import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGuide } from "@/lib/store";
import { GuideView } from "@/components/GuideView";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGuide(slug);
  if (!g) return { title: "Guide not found" };
  const noOAuth = g.composio && !g.composio.authSchemes.some((x) => /OAUTH/i.test(x));
  return { title: noOAuth ? `${g.name} setup: no OAuth app needed` : `${g.name} OAuth app setup: ${g.glance.production} to production`, description: g.verdict };
}

export default async function GuidePage({ params }: P) {
  const { slug } = await params;
  const g = await getGuide(slug);
  if (!g) notFound();
  return <GuideView g={g} />;
}
