// The one guide format. Seed guides, live agent guides and the UI all use it.
// Rule: every claim carries an evidence level and points at a source or a probe.

export type EvidenceLevel =
  | "tested" // an agent ran a real request and saw the result (see probes[])
  | "documented" // the provider's own docs or policy page say it
  | "community" // forum, blog, GitHub issue, third-party report
  | "inferred"; // reasoned from related facts, no direct source

export type Who = "agent" | "human" | "both";

export interface Evidence {
  level: EvidenceLevel;
  refs: string[]; // ids from sources[] ("s1") or probes[] ("p1")
}

export interface Step {
  text: string; // one action, imperative, max about 25 words
  who: Who; // who can do it: a coding/browser agent, a human, or both
  whyHuman?: string; // only when who != "agent": login, payment, legal, 2FA, etc.
  evidence: Evidence;
}

export interface Phase {
  id: string; // "create-app" | "configure" | "test" | "review" | "launch" ...
  title: string;
  effort: string; // active work, e.g. "10 min", "2-4 hours"
  wait: string; // calendar wait with nobody working, e.g. "none", "3-5 business days"
  required: "always" | "conditional";
  condition?: string; // when required = conditional: the trigger, e.g. "only if you use restricted scopes"
  steps: Step[];
}

export interface Fact {
  title: string;
  detail: string;
  evidence: Evidence;
}

export interface Blocker {
  situation: string; // "Google rejects your demo video"
  whatToDo: string; // the next concrete move
  evidence: Evidence;
}

export interface Probe {
  id: string; // "p1"
  what: string; // what the agent wanted to learn
  request: string; // e.g. "GET https://slack.com/.well-known/openid-configuration"
  result: string; // status code + the key observation
  observedAt: string; // ISO date
}

export interface Source {
  id: string; // "s1"
  title: string;
  url: string;
  kind: "official" | "community";
  accessed: string; // ISO date
  // Set by the server after a live run, never by the model:
  // "fetched" = the agent opened this URL in the run; "search" = it only saw it in search results;
  // "none" = cited without being seen in the run.
  opened?: "fetched" | "search" | "none";
}

// Written by the server after a live run. It is the audit trail of the run.
export interface RunAudit {
  model: string;
  durationSec: number;
  searches: number;
  fetches: number;
  probes: number;
  downgraded: number; // claims whose evidence level the server lowered
  notes: string[];
}

export interface Guide {
  slug: string;
  name: string; // "Gmail"
  provider: string; // "Google"
  website: string;
  category: string; // "Email", "CRM", "Dev tools" ...
  // Is a Composio-managed OAuth app available (so the developer can start without their own)?
  composioManaged: boolean | null;
  /** Read from Composio's toolkit page by the server. Absent when no toolkit page exists. */
  composio?: import("./composio").ComposioFacts | null;

  verdict: string; // one sentence a developer can repeat to their manager
  // 1 = create and go in minutes; 2 = self-serve, some config; 3 = review for common cases;
  // 4 = review + security assessment or business checks; 5 = partner gated, may be refused
  difficulty: 1 | 2 | 3 | 4 | 5;
  gate: "none" | "conditional-review" | "review-required" | "partner-gated";

  // The four numbers for cards and the page header. Max about 22 characters each.
  glance: {
    firstToken: string; // "15 min"
    production: string; // "2-3 months"
    approvalWait: string; // "6+ weeks" or "none"
    cost: string; // "free" or "$540+ per year"
  };

  time: {
    toFirstToken: string; // dev app working for your own account, e.g. "15 min"
    toProduction: string; // any user can connect, e.g. "4-8 weeks"
    approvalWait: string; // the pure waiting part, e.g. "none" or "2-6 weeks"
    activeEffort: string; // total human hands-on time, e.g. "1-2 days"
    cost: string; // fees, e.g. "free" or "security assessment about $500-$4,500 per year"
    evidence: Evidence;
  };

  phases: Phase[];
  requirements: Fact[]; // things you must have: privacy policy URL, verified domain, company page...
  gotchas: Fact[]; // nuances that bite: token expiry in test mode, user caps, scope tiers, rate limits
  blockers: Blocker[];

  agentCan: string[]; // short lines
  humanMust: string[]; // short lines

  oauth: {
    authorizeUrl: string;
    tokenUrl: string;
    pkce: string; // "required" | "supported" | "not supported" | "unknown"
    refreshTokens: string; // behaviour and lifetime in one line
    redirectRules: string; // https only? exact match? localhost allowed?
    scopeModel: string; // one line on how scopes or permissions are granted
  };

  probes: Probe[];
  sources: Source[];
  uncertain: string[]; // what we could not verify; be specific
  corrections?: string[]; // things first believed, then corrected by a source or probe

  generatedAt: string; // ISO date
  generatedBy: "seed-research" | "live-agent";
  audit?: RunAudit;
}
