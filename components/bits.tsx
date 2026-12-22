import type { Evidence, Guide, Who } from "@/lib/schema";

export const GATE_LABEL: Record<Guide["gate"], string> = {
  none: "No provider review",
  "conditional-review": "Review for some uses",
  "review-required": "Review required",
  "partner-gated": "Partner gated",
};

export const DIFF_LABEL = ["", "Create and go", "Self-serve", "Review for common uses", "Review plus checks", "Partner gated"];

export function Pips({ n, label = true }: { n: number; label?: boolean }) {
  return (
    <span className="diff" title={`Difficulty ${n} of 5`}>
      <span className={`pips d${n}`} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} className={i <= n ? "on" : ""} />
        ))}
      </span>
      <span>
        {n}/5{label ? ` · ${DIFF_LABEL[n]}` : ""}
      </span>
    </span>
  );
}

export function GateChip({ gate }: { gate: Guide["gate"] }) {
  return <span className={`chip gate-${gate}`}>{GATE_LABEL[gate]}</span>;
}

const WHO_LABEL: Record<Who, string> = { agent: "Agent", human: "You", both: "Both" };
export function WhoBadge({ who }: { who: Who }) {
  return <span className={`who ${who}`}>{WHO_LABEL[who]}</span>;
}

const EV_LABEL = { tested: "Probed", documented: "Documented", community: "Community", inferred: "Estimate" } as const;
export function Ev({ e }: { e: Evidence & { claimed?: string } }) {
  return (
    <span className={`ev ${e.level}`} title={e.claimed ? `The agent claimed "${e.claimed}". The server lowered it.` : undefined}>
      {EV_LABEL[e.level]}
      {e.claimed ? " ↓" : ""}
      {e.refs.map((r) => (
        <a key={r} href={`#${r}`}>
          {r}
        </a>
      ))}
    </span>
  );
}

export function evidenceCounts(g: Guide) {
  const c = { tested: 0, documented: 0, community: 0, inferred: 0 };
  const walk = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.level === "string" && Array.isArray(o.refs) && o.level in c) c[o.level as keyof typeof c]++;
      else Object.values(o).forEach(walk);
    }
  };
  walk({ t: g.time, p: g.phases, r: g.requirements, go: g.gotchas, b: g.blockers });
  return c;
}
