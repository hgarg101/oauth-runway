import Link from "next/link";
import { AskForm } from "@/components/AskForm";
import { toCard } from "@/components/GuideCard";
import { Library } from "@/components/Library";
import { Game } from "@/components/Game";
import { waitBucket, type Round } from "@/lib/wait";
import { generatedGuides, seedGuides, TOOLKITS } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const seeds = seedGuides();
  const live = (await generatedGuides().catch(() => [])).sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
  const managed = TOOLKITS.filter((t) => t.managed).length;
  const pool: Round[] = [...seeds, ...live].flatMap((g) => {
    const bucket = waitBucket(g.glance.approvalWait);
    return bucket ? [{ slug: g.slug, name: g.name, bucket, wait: g.glance.approvalWait, verdict: g.verdict }] : [];
  });
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>
            How long until your users can connect <mark>that app</mark>?
          </h1>
          <p className="lede">
            Before users can connect, you may need your own OAuth app with the provider, and the provider may need to
            approve it. Each guide tells you the steps, the wait, the cost, what an agent can do, and where you take
            over.
          </p>
          <AskForm names={TOOLKITS.map((t) => t.name)} examples={["Typeform", "Airtable", "Figma"]} />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="legend">
            <div>
              <span className="lab">Every claim shows its proof</span>
              <p>
                Probed means an agent sent a real request to the provider&apos;s endpoint. It does not mean someone clicked through the console. Documented means the provider&apos;s page says it. Community and
                Estimate are marked as such.
              </p>
            </div>
            <div>
              <span className="lab">Every step has an owner</span>
              <p>Agent, You, or Both. You see what you can hand off and where a login, payment or decision stops it.</p>
            </div>
            <div>
              <span className="lab">Waiting is separate from work</span>
              <p>Hands-on effort and approval wait are different numbers. Each phase shows both.</p>
            </div>
          </div>
        </div>
      </section>

      <Library
        seeds={seeds.map(toCard)}
        live={live.map(toCard)}
        intro={`${seeds.length} researched guides. Composio lists ${TOOLKITS.length.toLocaleString("en")} OAuth toolkits (${managed} with a managed app). The agent can research any of them live.`}
      />

      {pool.length >= 5 ? (
        <section className="section" id="game">
          <div className="wrap">
            <Game pool={pool} />
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="wrap">
          <div className="note-box calm">
            <Link href="/method">See what we checked, what we corrected, and what stayed open.</Link>
          </div>
        </div>
      </section>
    </>
  );
}
