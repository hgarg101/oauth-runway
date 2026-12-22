import { z } from "zod";

// Zod mirror of lib/schema.ts. The live agent's submit_guide tool uses it,
// and scripts/check-guides.mjs applies the same rules to the seed guides.

const Evidence = z.object({
  level: z.enum(["tested", "documented", "community", "inferred"]),
  refs: z.array(z.string()),
});

const Step = z.object({
  text: z.string().min(5),
  who: z.enum(["agent", "human", "both"]),
  whyHuman: z.string().optional(),
  evidence: Evidence,
});

const Phase = z.object({
  id: z.string(),
  title: z.string(),
  effort: z.string(),
  wait: z.string(),
  required: z.enum(["always", "conditional"]),
  condition: z.string().optional(),
  steps: z.array(Step).min(1),
});

const Fact = z.object({ title: z.string(), detail: z.string(), evidence: Evidence });
const Blocker = z.object({ situation: z.string(), whatToDo: z.string(), evidence: Evidence });

const Source = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  kind: z.enum(["official", "community"]),
  accessed: z.string(),
});

const Probe = z.object({
  id: z.string(),
  what: z.string(),
  request: z.string(),
  result: z.string(),
  observedAt: z.string(),
});

export const GuideDraft = z.object({
  name: z.string().describe("Product name, e.g. Gmail"),
  provider: z.string().describe("Company that runs the developer platform, e.g. Google"),
  website: z.string(),
  category: z.string(),
  verdict: z.string().describe("One sentence a developer can repeat to their manager"),
  difficulty: z.number().int().min(1).max(5),
  gate: z.enum(["none", "conditional-review", "review-required", "partner-gated"]),
  glance: z
    .object({
      firstToken: z.string().max(26),
      production: z.string().max(26),
      approvalWait: z.string().max(26),
      cost: z.string().max(26),
    })
    .describe("Headline numbers, max 22 characters each, e.g. '15 min', '2-3 months', 'none', 'free'"),
  time: z.object({
    toFirstToken: z.string(),
    toProduction: z.string(),
    approvalWait: z.string(),
    activeEffort: z.string(),
    cost: z.string(),
    evidence: Evidence,
  }),
  phases: z.array(Phase).min(2).max(7),
  requirements: z.array(Fact),
  gotchas: z.array(Fact),
  blockers: z.array(Blocker),
  agentCan: z.array(z.string()).min(1),
  humanMust: z.array(z.string()).min(1),
  oauth: z.object({
    authorizeUrl: z.string(),
    tokenUrl: z.string(),
    pkce: z.string(),
    refreshTokens: z.string(),
    redirectRules: z.string(),
    scopeModel: z.string(),
  }),
  sources: z.array(Source).min(1),
  uncertain: z.array(z.string()),
  corrections: z.array(z.string()).optional(),
});

export type GuideDraftT = z.infer<typeof GuideDraft>;

// Full stored guide (seed files). Looser on purpose: extra fields pass.
export const StoredGuide = GuideDraft.extend({
  slug: z.string(),
  composioManaged: z.boolean().nullable(),
  probes: z.array(Probe),
  generatedAt: z.string(),
  generatedBy: z.enum(["seed-research", "live-agent"]),
}).passthrough();

/** Every evidence ref must point at a known source or probe id. Returns the bad refs. */
export function danglingRefs(g: { sources: { id: string }[] }, probeIds: string[], raw: unknown): string[] {
  const known = new Set([...g.sources.map((s) => s.id), ...probeIds]);
  const bad = new Set<string>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.level === "string" && Array.isArray(o.refs)) {
        for (const r of o.refs) if (typeof r === "string" && !known.has(r)) bad.add(r);
      }
      Object.values(o).forEach(walk);
    }
  };
  walk(raw);
  return [...bad];
}

export const guideDraftJsonSchema = () => {
  const s = z.toJSONSchema(GuideDraft) as Record<string, unknown>;
  delete s.$schema;
  return s;
};
