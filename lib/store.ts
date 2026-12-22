import fs from "node:fs";
import path from "node:path";
import type { Guide } from "./schema";
import toolkits from "@/data/toolkits.json";

// Seed guides live in the repo (data/guides). Guides made by the live agent go to
// Vercel Blob when BLOB_READ_WRITE_TOKEN is set, else to the local disk.

const SEED_DIR = path.join(process.cwd(), "data", "guides");
const LOCAL_DIR = process.env.VERCEL ? "/tmp/generated" : path.join(process.cwd(), "data", "generated");
// Guides the live agent made during testing. Kept in the repo so the deployed demo shows real agent output from the start.
const EXAMPLE_DIR = path.join(process.cwd(), "data", "live-examples");
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export type Toolkit = { name: string; slug: string; managed: boolean };
export const TOOLKITS = toolkits as Toolkit[];

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Is there a Composio-managed OAuth app for this product? null = not in Composio's OAuth directory. */
export function composioStatus(name: string): { managed: boolean | null; toolkit?: Toolkit } {
  const n = norm(name);
  const t = TOOLKITS.find((k) => norm(k.name) === n || norm(k.slug) === n);
  return t ? { managed: t.managed, toolkit: t } : { managed: null };
}

function readDir(dir: string): Guide[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Guide);
}

export function seedGuides(): Guide[] {
  return readDir(SEED_DIR).sort((a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name));
}

export async function generatedGuides(): Promise<Guide[]> {
  const fresh = await storedGuides();
  const slugs = new Set(fresh.map((g) => g.slug));
  return [...fresh, ...readDir(EXAMPLE_DIR).filter((g) => !slugs.has(g.slug))];
}

async function storedGuides(): Promise<Guide[]> {
  if (useBlob()) {
    const { list } = await import("@vercel/blob");
    const { blobs } = await list({ prefix: "guides/", limit: 200 });
    const out = await Promise.all(
      blobs.map(async (b) => {
        try {
          return (await (await fetch(b.url, { cache: "no-store" })).json()) as Guide;
        } catch {
          return null;
        }
      }),
    );
    return out.filter((g): g is Guide => Boolean(g));
  }
  return readDir(LOCAL_DIR);
}

export async function getGuide(slug: string): Promise<Guide | null> {
  const seed = seedGuides().find((g) => g.slug === slug);
  if (seed) return seed;
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  if (useBlob()) {
    const { list } = await import("@vercel/blob");
    const { blobs } = await list({ prefix: `guides/${slug}.json`, limit: 1 });
    if (!blobs[0]) {
      const p = path.join(EXAMPLE_DIR, `${slug}.json`);
      return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, "utf8")) as Guide) : null;
    }
    return (await (await fetch(blobs[0].url, { cache: "no-store" })).json()) as Guide;
  }
  for (const dir of [LOCAL_DIR, EXAMPLE_DIR]) {
    const p = path.join(dir, `${slug}.json`);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8")) as Guide;
  }
  return null;
}

export async function saveGuide(g: Guide): Promise<void> {
  const body = JSON.stringify(g, null, 2);
  if (useBlob()) {
    const { put } = await import("@vercel/blob");
    await put(`guides/${g.slug}.json`, body, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(path.join(LOCAL_DIR, `${g.slug}.json`), body);
}

/** Find an existing guide for a free-text query (name, slug or URL). */
export async function findGuide(query: string): Promise<Guide | null> {
  const q = norm(query.replace(/^https?:\/\/(www\.)?/, "").replace(/\.(com|io|dev|app|so|co|net|org|us)(\/.*)?$/, ""));
  if (!q) return null;
  const all = [...seedGuides(), ...(await generatedGuides())];
  return all.find((g) => norm(g.slug) === q || norm(g.name) === q) ?? null;
}
