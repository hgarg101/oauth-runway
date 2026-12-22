// Shared by the server (home page) and the browser (the game).
export type Bucket = "none" | "days" | "weeks" | "months";
export interface Round {
  slug: string;
  name: string;
  bucket: Bucket;
  wait: string;
  verdict: string;
}

/** Read the bucket from a guide's own approval-wait text. Returns null when the text gives no number. */
export function waitBucket(wait: string): Bucket | null {
  const w = wait.toLowerCase();
  const num = Math.max(0, ...(w.match(/\d+/g) ?? []).map(Number));
  if (/^(none|no wait|0\b(?!-))/.test(w.trim())) return "none";
  if (/month/.test(w)) return "months";
  if (/week/.test(w)) return num >= 8 ? "months" : "weeks";
  if (/day/.test(w)) return num >= 14 ? "weeks" : "days";
  if (/hour/.test(w)) return "days";
  return null;
}

