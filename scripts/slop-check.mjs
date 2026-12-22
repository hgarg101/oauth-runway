// Slop check for every piece of text a reader sees: UI copy, README, seed guides, live examples.
// Rules adapted from hardikpandya/stop-slop (MIT): https://github.com/hardikpandya/stop-slop
// Run: npm run slop            (exit 1 on any hard finding)
//      npm run slop -- --all   (also list soft findings: adverbs, sweeping words)
import fs from "node:fs";
import path from "node:path";

const HARD = [
  [/\u2014/, "em dash"],
  [/\bhere'?s (the thing|what|why|this|that)\b/i, "throat-clearing opener"],
  [/\b(the truth is|it turns out|let me be clear|make no mistake|let that sink in|full stop\.)/i, "emphasis crutch"],
  [/\b(at its core|in today's|it'?s worth noting|at the end of the day|when it comes to|in a world where|the reality is)\b/i, "filler phrase"],
  [/\b(game.?changer|deep dive|double down|lean into|unpack|circle back|moving forward|landscape|seamless(ly)?|robust|leverage[sd]?|delve|unlock(s|ed)?|supercharge|effortless(ly)?|cutting.edge|revolutioni[sz]e|empower(s|ed)?)\b/i, "jargon or hype word"],
  [/\b(isn'?t|is not|aren'?t|not) (just |only |merely )?[^.;:!?]{1,60}[.;,] (it's|it is|they're|they are) /i, "binary contrast (not X, it is Y)"],
  [/\bnot (just|only) [^.]{1,60} but( also)?\b/i, "additive hedge (not just X but Y)"],
  [/\b(really|literally|genuinely|honestly|simply|actually|truly|fundamentally|inherently|crucially|importantly|interestingly|deeply)\b/i, "empty adverb"],
  [/\b(think about it|what if you could|and that'?s okay|plot twist|spoiler:)\b/i, "rhetorical setup"],
  [/\bthe (stakes|implications|consequences|reasons) are\b/i, "vague declarative"],
];
const SOFT = [
  [/\bjust\b/i, "just"],
  [/\b(every|always|never|everyone|nobody)\b/i, "sweeping word (check it is literal)"],
  [/^(what|when|where|which|who|why|how)\b[^?]*\.$/i, "Wh- opener"],
];
const all = process.argv.includes("--all");

function strings(file) {
  const raw = fs.readFileSync(file, "utf8");
  if (file.endsWith(".json")) {
    const out = [];
    const walk = (v, k) => {
      if (typeof v === "string") {
        if (!["url", "request", "result", "authorizeUrl", "tokenUrl", "id", "slug", "accessed", "observedAt", "website"].includes(k) && !/^https?:/.test(v)) out.push(v);
      } else if (Array.isArray(v)) v.forEach((x) => walk(x, k));
      else if (v && typeof v === "object") for (const [kk, x] of Object.entries(v)) if (kk !== "probes" && kk !== "sources") walk(x, kk);
    };
    walk(JSON.parse(raw), "");
    return out;
  }
  if (file.endsWith(".md")) return raw.replace(/```[\s\S]*?```/g, "").split("\n");
  // tsx: JSX text and string literals shown to the reader
  const out = [];
  for (const m of raw.matchAll(/>([^<>{}]{12,})</g)) out.push(m[1]);
  for (const m of raw.matchAll(/["'`]([A-Z][^"'`\n]{18,})["'`]/g)) out.push(m[1]);
  return out;
}

const files = [
  "README.md",
  ...["app", "components"].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => path.join(d, f))),
  ...["data/guides", "data/live-examples", "data/verification"].flatMap((d) => (fs.existsSync(d) ? fs.readdirSync(d).map((f) => path.join(d, f)) : [])),
];
let hard = 0, soft = 0;
for (const f of files) {
  const found = [];
  for (const s of strings(f)) {
    const sentences = s.split(/(?<=[.!?])\s+/);
    for (const [re, why] of HARD) if (re.test(s)) { found.push(`  HARD ${why}: "${s.trim().slice(0, 150)}"`); hard++; }
    if (all) for (const sent of sentences) for (const [re, why] of SOFT) if (re.test(sent.trim())) { found.push(`  soft ${why}: "${sent.trim().slice(0, 110)}"`); soft++; }
  }
  if (found.length) console.log(`${f}\n${found.join("\n")}`);
}
console.log(`\n${files.length} files checked. ${hard} hard finding${hard === 1 ? "" : "s"}${all ? `, ${soft} soft` : ""}.`);
process.exit(hard ? 1 : 0);
