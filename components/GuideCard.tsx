import Link from "next/link";
import type { Guide } from "@/lib/schema";
import { GateChip, Pips, evidenceCounts } from "./bits";
import { NEED_LABEL, need, type Need } from "./ComposioPanel";

// The slim shape a card needs. The home page sends this to the browser, not the full guides.
export interface CardData {
  slug: string;
  name: string;
  category: string;
  live: boolean;
  gate: Guide["gate"];
  difficulty: number;
  verdict: string;
  glance: Guide["glance"];
  steps: number;
  humanSteps: number;
  need: Need; // does a Composio developer need this guide?
  proven: number; // share of claims that are Tested or Documented, 0-100
}

export function toCard(g: Guide): CardData {
  const steps = g.phases.flatMap((p) => p.steps);
  const c = evidenceCounts(g);
  const total = c.tested + c.documented + c.community + c.inferred;
  return {
    slug: g.slug,
    name: g.name,
    category: g.category,
    live: g.generatedBy === "live-agent",
    gate: g.gate,
    difficulty: g.difficulty,
    verdict: g.verdict,
    glance: g.glance,
    need: need(g.composio),
    steps: steps.length,
    humanSteps: steps.filter((s) => s.who !== "agent").length,
    proven: total ? Math.round(((c.tested + c.documented) / total) * 100) : 0,
  };
}

export function GuideCard({ g, focus = "easy", mine }: { g: CardData; focus?: "need" | "easy" | "you" | "proof"; mine?: number }) {
  return (
    <Link href={`/g/${g.slug}`} className="card">
      <div className="card-top">
        <div>
          <h3>{g.name}</h3>
          <span className="small muted">{g.category}</span>
        </div>
        {g.live ? <span className="chip live">Live run</span> : null}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span className={`chip need-${g.need}`}>{NEED_LABEL[g.need]}</span>
        <GateChip gate={g.gate} />
        <Pips n={g.difficulty} label={false} />
      </div>
      <p className="verdict">{g.verdict}</p>
      {mine ? (
        <span className="card-mine">
          {mine >= g.steps ? "✓ Path complete" : `Your progress: ${Math.min(mine, g.steps)} of ${g.steps} steps`}
        </span>
      ) : null}
      <p className="card-stats">
        <span className={focus === "you" ? "hit" : ""}>
          {g.humanSteps} of {g.steps} steps need you
        </span>
        <span className={focus === "proof" ? "hit" : ""}>{g.proven}% probed or documented</span>
      </p>
      <dl className="kv">
        <div>
          <dt>First token</dt>
          <dd>{g.glance.firstToken}</dd>
        </div>
        <div>
          <dt>Production</dt>
          <dd>{g.glance.production}</dd>
        </div>
        <div>
          <dt>Approval wait</dt>
          <dd>{g.glance.approvalWait}</dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>{g.glance.cost}</dd>
        </div>
      </dl>
    </Link>
  );
}
