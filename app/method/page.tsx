import Link from "next/link";
import { seedGuides } from "@/lib/store";
import { verifications } from "@/lib/verification";
import { evidenceCounts } from "@/components/bits";

export const dynamic = "force-dynamic";
export const metadata = { title: "How we check the guides" };

const V_LABEL = { confirmed: "Confirmed", corrected: "Corrected", unverifiable: "Could not verify" } as const;
const V_CLASS = { confirmed: "tested", corrected: "community", unverifiable: "inferred" } as const;

export default function Method() {
  const guides = seedGuides();
  const checks = verifications();
  const all = checks.flatMap((c) => c.claims);
  const count = (v: string) => all.filter((c) => c.verdict === v).length;
  const tot = guides.reduce(
    (a, g) => {
      const c = evidenceCounts(g);
      return { tested: a.tested + c.tested, documented: a.documented + c.documented, community: a.community + c.community, inferred: a.inferred + c.inferred };
    },
    { tested: 0, documented: 0, community: 0, inferred: 0 },
  );
  const probes = guides.reduce((a, g) => a + g.probes.length, 0);
  const sources = guides.reduce((a, g) => a + g.sources.length, 0);
  const open = guides.reduce((a, g) => a + g.uncertain.length, 0);
  const name = (slug: string) => guides.find((g) => g.slug === slug)?.name ?? slug;

  return (
    <div className="wrap" style={{ paddingTop: 48 }}>
      <h1>How we check the guides</h1>
      <p className="g-verdict">
        A setup guide is only useful if you know how far to trust each line. This page shows what was tested, what a
        second agent checked, what it corrected, and what is still open.
      </p>

      <section className="block">
        <h2>Three layers of evidence</h2>
        <div className="facts" style={{ marginTop: 16 }}>
          <div className="fact">
            <h4>1. Research agent, one per app</h4>
            <p>
              It reads the provider&apos;s own docs and policy pages. It uses forums only for real review times and
              rejection reasons. Every claim gets one of four labels and points at a source or a probe.
            </p>
          </div>
          <div className="fact">
            <h4>2. Probes: the part we could attempt</h4>
            <p>
              Agents sent {probes} real requests to public OAuth endpoints with fake values: discovery documents,
              authorize and token URLs, registration paths, console pages. These are the only claims marked Probed. A probe proves the endpoint answers. It does not prove the console flow.
            </p>
          </div>
          <div className="fact">
            <h4>3. Independent check on a sample</h4>
            <p>
              A second agent took {checks.length} guides, picked the claims that hurt most if wrong, opened the cited
              pages again and re-ran probes. It fixed the guide when the source disagreed.
            </p>
          </div>
          <div className="fact">
            <h4>One real setup, and what nobody did</h4>
            <p>
              For GitHub, a human signed in and a browser agent registered a real OAuth app, built a Composio auth
              config on it and saw one connected account turn Active. The human handled the secret and the consent
              screen. See probes p10 to p12 in the <Link href="/g/github">GitHub guide</Link>. For the other apps no
              one created an app, and nothing was sent for review. So their console steps are Documented at best, and
              no review time is first-hand.
            </p>
          </div>
        </div>
      </section>

      <section className="block">
        <h2>The library in numbers</h2>
        <div className="tiles">
          <div className="tile">
            <span className="lab">Claims with a label</span>
            <b>{tot.tested + tot.documented + tot.community + tot.inferred}</b>
            <p>
              {tot.tested} probed, {tot.documented} documented, {tot.community} community, {tot.inferred} estimates
            </p>
          </div>
          <div className="tile">
            <span className="lab">Sources read</span>
            <b>{sources}</b>
            <p>Across {guides.length} guides, each with a link</p>
          </div>
          <div className="tile">
            <span className="lab">Sample re-checked</span>
            <b>{all.length} claims</b>
            <p>
              {count("confirmed")} confirmed, {count("corrected")} corrected, {count("unverifiable")} could not be verified
            </p>
          </div>
          <div className="tile wait">
            <span className="lab">Still open</span>
            <b>{open} points</b>
            <p>Listed under Not verified on each guide</p>
          </div>
        </div>
      </section>

      <section className="block">
        <h2>What research corrected</h2>
        <p className="sub">
          These are beliefs we, a search summary or an older page held at the start. A primary source or a probe said
          otherwise. Each guide lists its own.
        </p>
        <div className="panel">
          <ul className="plainlist">
            <li>
              <b>Our own brief was wrong twice.</b> It told agents that Docusign Go-Live needs 20 successful API calls.
              A Docusign employee post of 3 Oct 2025 removed that rule. It also gave one fixed Composio redirect URI
              from a legacy page. Composio&apos;s toolkit pages show a different path, so guides now say: copy the value from
              your auth config screen.
            </li>
            {guides
              .filter((g) => g.corrections?.length)
              .map((g) => (
                <li key={g.slug}>
                  <b>
                    <Link href={`/g/${g.slug}`}>{g.name}</Link>:
                  </b>{" "}
                  {g.corrections![0]}
                  {g.corrections!.length > 1 ? ` (+${g.corrections!.length - 1} more on the guide)` : ""}
                </li>
              ))}
          </ul>
        </div>
      </section>

      <section className="block">
        <h2>Independent check, claim by claim</h2>
        {checks.length === 0 ? <p className="muted">The check is still running.</p> : null}
        {checks.map((c) => (
          <div className="panel" key={c.slug} style={{ marginTop: 16 }}>
            <h3>
              <Link href={`/g/${c.slug}`}>{name(c.slug)}</Link>
            </h3>
            <p className="small muted" style={{ margin: "4px 0 8px" }}>
              {c.summary}
            </p>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <tbody>
                  {c.claims.map((k, i) => (
                    <tr key={i}>
                      <th style={{ width: 150 }}>
                        <span className={`ev ${V_CLASS[k.verdict]}`}>{V_LABEL[k.verdict]}</span>
                        <div className="small" style={{ fontWeight: 400, marginTop: 4 }}>
                          {k.method}
                        </div>
                      </th>
                      <td>
                        <b>{k.claim}</b>
                        <div className="muted small" style={{ marginTop: 4 }}>
                          {k.finding}
                          {k.change ? <> <b>Changed:</b> {k.change}</> : null}{" "}
                          {k.sourceUrl ? (
                            <a href={k.sourceUrl} target="_blank" rel="noreferrer noopener">
                              source
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      <section className="block">
        <h2>Server checks on the live agent</h2>
        <div className="panel">
          <ul className="plainlist">
            <li>The server logs every page the agent opens. If a Documented claim cites pages the agent did not open, the server lowers it to Community or Estimate and marks the badge.</li>
            <li>The agent cannot write its own probe results. The server runs each probe, keeps the log and attaches it. The server lowers a Tested claim that has no real probe id.</li>
            <li>Every evidence reference must match a source or probe id. If one does not, the server rejects the draft and the agent must fix it.</li>
            <li>Probes are read-only: HTTPS only, public hosts only, no redirects followed, no credentials, 8 per run.</li>
            <li>The agent treats the typed app name as a name only. It cannot change the agent&apos;s rules.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
