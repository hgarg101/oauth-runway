import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGuide } from "@/lib/store";
import { ComposioPanel, ComposioVerdict } from "@/components/ComposioPanel";
import { Ev, GateChip, Pips, WhoBadge, evidenceCounts } from "@/components/bits";
import { CopyBar } from "@/components/CopyBar";
import { LensBar, LensRoot, Path, ProofFilter, StatusTracker } from "@/components/Lens";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGuide(slug);
  if (!g) return { title: "Guide not found" };
  const noOAuth = g.composio && !g.composio.authSchemes.some((x) => /OAUTH/i.test(x));
  return { title: noOAuth ? `${g.name} setup: no OAuth app needed` : `${g.name} OAuth app setup: ${g.glance.production} to production`, description: g.verdict };
}

const isWait = (w: string) => !/^(none|no wait|0|n\/a)/i.test(w.trim());

export default async function GuidePage({ params }: P) {
  const { slug } = await params;
  const g = await getGuide(slug);
  if (!g) notFound();
  const c = evidenceCounts(g);
  const total = c.tested + c.documented + c.community + c.inferred;
  const steps = g.phases.flatMap((p) => p.steps);
  // Freshness window by gate: review rules change fastest, so gated guides expire first.
  const windowDays = g.gate === "none" ? 90 : g.gate === "conditional-review" ? 60 : 30;
  const ageDays = Math.floor((Date.now() - new Date(g.generatedAt).getTime()) / 86400000);
  const stale = ageDays > windowDays;
  const nAgent = steps.filter((s) => s.who === "agent").length;
  const nBoth = steps.filter((s) => s.who === "both").length;
  const nHuman = steps.filter((s) => s.who === "human").length;

  return (
    <LensRoot slug={g.slug}>
      <section className="g-head">
        <p className="crumb">
          <Link href="/#library">Library</Link> / {g.category}
        </p>
        <div className="g-title">
          <h1>{g.name}</h1>
          {g.generatedBy === "live-agent" ? <span className="chip live">Live run</span> : null}
        </div>
        <p className="g-verdict">{g.verdict}</p>
        <div className="g-meta">
          <GateChip gate={g.gate} />
          <Pips n={g.difficulty} />
        </div>

        <ComposioVerdict g={g} />

        <div className="tiles">
          <div className="tile">
            <span className="lab">First token</span>
            <b>{g.glance.firstToken}</b>
            <p>{g.time.toFirstToken}</p>
          </div>
          <div className="tile">
            <span className="lab">Open to any user</span>
            <b>{g.glance.production}</b>
            <p>{g.time.toProduction}</p>
          </div>
          <div className={`tile ${isWait(g.glance.approvalWait) ? "wait" : ""}`}>
            <span className="lab">Approval wait</span>
            <b>{g.glance.approvalWait}</b>
            <p>{g.time.approvalWait}</p>
          </div>
          <div className="tile">
            <span className="lab">Cost</span>
            <b>{g.glance.cost}</b>
            <p>{g.time.cost}</p>
          </div>
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          Hands-on effort: {g.time.activeEffort} <Ev e={g.time.evidence} />
          {Object.values(g.glance).some((v) => v.includes("*"))
            ? " * Not a first-hand number: a provider maximum or a community report. Read the text under it."
            : ""}
        </p>

        <div className="evbar">
          <span>
            Proof behind {total} claims:
          </span>
          <ProofFilter counts={c} />
          <span>
            Verified {g.generatedAt}, {stale ? <b>past its {windowDays}-day window: re-run before you rely on it</b> : <>fresh for {windowDays - ageDays} more days</>}.{" "}
            <a href="#not-verified">{g.uncertain.length} open points</a>.
          </span>
        </div>
        <CopyBar slug={g.slug} name={g.name} />
      </section>

      {g.audit ? (
        <div className="note-box calm">
          <b>Live run audit.</b> {g.audit.model}, {g.audit.durationSec} s, {g.audit.searches} searches, {g.audit.fetches}{" "}
          pages opened, {g.audit.probes} probes. {g.audit.notes.join(" ")}
        </div>
      ) : null}

      <section className="block" id="steps">
        <h2>The path</h2>
        <LensBar
          counts={{ agent: nAgent, both: nBoth, human: nHuman }}
          plan={`For planning: ${g.time.activeEffort} Approval wait: ${g.glance.approvalWait}. Cost: ${g.glance.cost}. Step detail is hidden.`}
        />
        <StatusTracker slug={g.slug} wait={g.glance.approvalWait} needsReview={g.gate !== "none"} />
        <Path phases={g.phases} wait={g.glance.approvalWait} />
      </section>

      <ComposioPanel g={g} />

      <section className="block">
        <h2>Who does what</h2>
        <div className="split" style={{ marginTop: 16 }}>
          <div className="panel">
            <h3>
              <WhoBadge who="agent" /> An agent can do this
            </h3>
            <ul className="ticks">
              {g.agentCan.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="panel">
            <h3>
              <WhoBadge who="human" /> You take over here
            </h3>
            <ul className="ticks you">
              {g.humanMust.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {g.blockers.length ? (
        <section className="block" id="blockers">
          <h2>If you hit a blocker</h2>
          <div className="facts" style={{ marginTop: 16 }}>
            {g.blockers.map((b, i) => (
              <div className="fact blocker" key={i} data-level={b.evidence.level}>
                <h4>{b.situation}</h4>
                <p>
                  <b>Next move:</b> {b.whatToDo}
                </p>
                <Ev e={b.evidence} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="block">
        <h2>What you must have</h2>
        <div className="facts" style={{ marginTop: 16 }}>
          {g.requirements.map((f, i) => (
            <div className="fact" key={i} data-level={f.evidence.level}>
              <h4>{f.title}</h4>
              <p>{f.detail}</p>
              <Ev e={f.evidence} />
            </div>
          ))}
        </div>
      </section>

      <section className="block">
        <h2>Rules that trip people up</h2>
        <div className="facts" style={{ marginTop: 16 }}>
          {g.gotchas.map((f, i) => (
            <div className="fact" key={i} data-level={f.evidence.level}>
              <h4>{f.title}</h4>
              <p>{f.detail}</p>
              <Ev e={f.evidence} />
            </div>
          ))}
        </div>
      </section>

      <section className="block dev-only">
        <h2>OAuth facts</h2>
        <div className="panel" style={{ marginTop: 16, padding: 8 }}>
          <table className="table">
            <tbody>
              <tr>
                <th>Authorize URL</th>
                <td className="mono">{g.oauth.authorizeUrl}</td>
              </tr>
              <tr>
                <th>Token URL</th>
                <td className="mono">{g.oauth.tokenUrl}</td>
              </tr>
              <tr>
                <th>PKCE</th>
                <td>{g.oauth.pkce}</td>
              </tr>
              <tr>
                <th>Refresh tokens</th>
                <td>{g.oauth.refreshTokens}</td>
              </tr>
              <tr>
                <th>Redirect rules</th>
                <td>{g.oauth.redirectRules}</td>
              </tr>
              <tr>
                <th>Scope model</th>
                <td>{g.oauth.scopeModel}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="block dev-only" id="tested">
        <h2>What the agent probed</h2>
        <p className="sub">
          Real requests with fake values, no login. Nobody created an app or sent one for review, so console steps rest
          on documentation.
        </p>
        <div className="panel">
          {g.probes.length ? (
            g.probes.map((p) => (
              <div className="probe" key={p.id} id={p.id}>
                <span className="id">{p.id}</span> {p.what}
                <code className="req mono">{p.request}</code>
                <span className="res">{p.result}</span>
              </div>
            ))
          ) : (
            <p className="muted">No probe ran for this guide. Every claim rests on documents.</p>
          )}
        </div>
      </section>

      <section className="block" id="not-verified">
        <h2>Not verified</h2>
        <p className="sub">Check these yourself before you plan around them.</p>
        <div className="panel">
          {g.uncertain.length ? (
            <ul className="plainlist">
              {g.uncertain.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">The agent listed no open points. Read the estimates with care all the same.</p>
          )}
        </div>
      </section>

      {g.corrections?.length ? (
        <section className="block">
          <h2>Corrected during research</h2>
          <p className="sub">Beliefs that a source or a probe proved wrong.</p>
          <div className="panel">
            <ul className="plainlist">
              {g.corrections.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="block" id="sources">
        <h2>Sources</h2>
        <div className="panel">
          <ul className="srcs">
            {g.sources.map((s) => (
              <li key={s.id} id={s.id}>
                <span className="id">{s.id}</span>
                <a href={s.url} target="_blank" rel="noreferrer noopener">
                  {s.title}
                </a>
                <span className="small muted">
                  {s.kind === "official" ? "Official" : "Third party"}
                  {s.opened ? ` · ${s.opened === "fetched" ? "opened in the run" : s.opened === "search" ? "seen in search only" : "not seen in the run"}` : ` · read ${s.accessed}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </LensRoot>
  );
}
