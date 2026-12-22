import type { Evidence, Guide } from "./schema";

const WHO = { agent: "AGENT", human: "YOU", both: "AGENT + YOU" } as const;
const ev = (e: Evidence) => `[${e.level}${e.refs.length ? ": " + e.refs.join(", ") : ""}]`;

/** The guide as Markdown. Made to paste into a doc, a ticket, or a coding agent's context. */
export function guideToMarkdown(g: Guide, origin = ""): string {
  const L: string[] = [];
  L.push(`# ${g.name}: OAuth app setup guide`);
  L.push("");
  L.push(`> ${g.verdict}`);
  L.push("");
  L.push(`- Difficulty: ${g.difficulty} of 5 (gate: ${g.gate})`);
  L.push(`- Time to first token: ${g.time.toFirstToken}`);
  L.push(`- Time to production: ${g.time.toProduction}`);
  L.push(`- Approval wait: ${g.time.approvalWait}`);
  L.push(`- Hands-on effort: ${g.time.activeEffort}`);
  L.push(`- Cost: ${g.time.cost}`);
  L.push(
    g.composio
      ? `- On Composio (${g.composio.url}, read ${g.composio.checkedAt}): auth ${g.composio.authSchemes.join(", ")}; managed OAuth app: ${g.composio.managed}. ${g.composio.managed === "yes" ? "You can skip your own app until you need your consent-screen name, extra scopes or your own rate limit." : g.composio.managed === "no" ? "You must register your own app." : "No OAuth app to register."} Redirect URI to register: ${g.composio.redirectUri ?? "https://backend.composio.dev/api/v3/toolkits/auth/callback"} (must equal oauth_redirect_uri in the auth config).`
      : "- On Composio: no toolkit page found for this app.",
  );
  L.push(`- Researched: ${g.generatedAt} by ${g.generatedBy === "live-agent" ? "the live agent" : "seed research agents"}${origin ? ` (${origin}/g/${g.slug})` : ""}`);
  L.push("");
  L.push("Evidence tags: `tested` = an agent sent a real request to the provider's endpoint (a probe, not a console walk-through); `documented` = provider docs; `community` = third party; `inferred` = estimate.");
  L.push("");
  L.push("## Steps");
  g.phases.forEach((p, i) => {
    L.push("");
    L.push(`### ${i + 1}. ${p.title}${p.required === "conditional" ? " (conditional)" : ""}`);
    L.push(`Effort: ${p.effort}. Wait: ${p.wait}.${p.condition ? ` When: ${p.condition}` : ""}`);
    L.push("");
    p.steps.forEach((s) => {
      L.push(`- [ ] **${WHO[s.who]}** ${s.text} ${ev(s.evidence)}${s.whyHuman ? `\n  - Why a human: ${s.whyHuman}` : ""}`);
    });
  });
  const facts = (title: string, items: { title: string; detail: string; evidence: Evidence }[]) => {
    if (!items.length) return;
    L.push("", `## ${title}`, "");
    items.forEach((f) => L.push(`- **${f.title}.** ${f.detail} ${ev(f.evidence)}`));
  };
  facts("Requirements", g.requirements);
  facts("Rules that trip people up", g.gotchas);
  if (g.blockers.length) {
    L.push("", "## If you hit a blocker", "");
    g.blockers.forEach((b) => L.push(`- **${b.situation}.** ${b.whatToDo} ${ev(b.evidence)}`));
  }
  L.push("", "## What an agent can do", "", ...g.agentCan.map((x) => `- ${x}`));
  L.push("", "## Where you take over", "", ...g.humanMust.map((x) => `- ${x}`));
  L.push("", "## OAuth facts", "");
  L.push(`- Authorize URL: ${g.oauth.authorizeUrl}`);
  L.push(`- Token URL: ${g.oauth.tokenUrl}`);
  L.push(`- PKCE: ${g.oauth.pkce}`);
  L.push(`- Refresh tokens: ${g.oauth.refreshTokens}`);
  L.push(`- Redirect rules: ${g.oauth.redirectRules}`);
  L.push(`- Scope model: ${g.oauth.scopeModel}`);
  if (g.probes.length) {
    L.push("", "## What was tested", "");
    g.probes.forEach((p) => L.push(`- **${p.id}** ${p.what}\n  - \`${p.request}\`\n  - ${p.result}`));
  }
  if (g.uncertain.length) L.push("", "## Not verified", "", ...g.uncertain.map((x) => `- ${x}`));
  if (g.corrections?.length) L.push("", "## Corrected during research", "", ...g.corrections.map((x) => `- ${x}`));
  L.push("", "## Sources", "");
  g.sources.forEach((s) => L.push(`- **${s.id}** [${s.title}](${s.url}) (${s.kind}, read ${s.accessed})`));
  L.push("");
  return L.join("\n");
}
