import fs from "node:fs";
import path from "node:path";

export interface CheckedClaim {
  claim: string;
  where: string;
  method: string;
  sourceUrl?: string;
  verdict: "confirmed" | "corrected" | "unverifiable";
  finding: string;
  change?: string;
}
export interface Verification {
  slug: string;
  checkedAt: string;
  claims: CheckedClaim[];
  summary: string;
}

export function verifications(): Verification[] {
  const dir = path.join(process.cwd(), "data", "verification");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Verification);
}
