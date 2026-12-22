// Structural check for every seed guide. Run: npm run check
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data", "guides");
let bad = 0;
const LEVELS = ["tested", "documented", "community", "inferred"];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const g = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const errs = [];
  const ids = new Set([...g.sources.map((s) => s.id), ...g.probes.map((p) => p.id)]);
  const probeIds = new Set(g.probes.map((p) => p.id));
  let claims = 0;
  const walk = (v, where) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${where}[${i}]`));
    if (v && typeof v === "object") {
      if (typeof v.level === "string" && Array.isArray(v.refs)) {
        claims++;
        if (!LEVELS.includes(v.level)) errs.push(`${where}: unknown level ${v.level}`);
        for (const r of v.refs) if (!ids.has(r)) errs.push(`${where}: ref ${r} points nowhere`);
        if (v.level === "tested" && !v.refs.some((r) => probeIds.has(r))) errs.push(`${where}: tested without a probe`);
        if (["documented", "community"].includes(v.level) && v.refs.length === 0) errs.push(`${where}: ${v.level} without a source`);
        return;
      }
      for (const [k, x] of Object.entries(v)) walk(x, where ? `${where}.${k}` : k);
    }
  };
  walk(g, "");
  for (const k of ["slug", "name", "verdict", "glance", "time", "phases", "oauth", "agentCan", "humanMust", "uncertain"]) if (!(k in g)) errs.push(`missing ${k}`);
  for (const [k, v] of Object.entries(g.glance ?? {})) if (String(v).length > 26) errs.push(`glance.${k} too long`);
  if (JSON.stringify(g).includes("\u2014")) errs.push("contains an em dash");
  for (const s of g.sources) if (!/^https:\/\//.test(s.url)) errs.push(`source ${s.id} is not https`);
  console.log(`${errs.length ? "FAIL" : "ok  "} ${g.slug.padEnd(11)} ${claims} claims, ${g.sources.length} sources, ${g.probes.length} probes`);
  errs.forEach((e) => console.log("     " + e));
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
