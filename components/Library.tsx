"use client";

import { useEffect, useState } from "react";
import { GuideCard, type CardData } from "./GuideCard";

type Sort = "need" | "easy" | "you" | "proof";
const SORTS: { id: Sort; label: string; note: string }[] = [
  { id: "need", label: "Own app required first", note: "Guides you cannot skip come first: Composio has no managed app for them." },
  { id: "easy", label: "Easiest first", note: "Sorted by difficulty, 1 to 5." },
  { id: "you", label: "Least work for you", note: "Sorted by the number of steps that need a human." },
  { id: "proof", label: "Strongest proof", note: "Sorted by the share of claims that are Probed or Documented." },
];
const RANK = { own: 0, skip: 1, "no-oauth": 2, unknown: 3 } as const;
const by: Record<Sort, (a: CardData, b: CardData) => number> = {
  need: (a, b) => RANK[a.need] - RANK[b.need] || a.difficulty - b.difficulty,
  easy: (a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name),
  you: (a, b) => a.humanSteps - b.humanSteps || a.difficulty - b.difficulty,
  proof: (a, b) => b.proven - a.proven || a.difficulty - b.difficulty,
};

export function Library({ seeds, live, intro }: { seeds: CardData[]; live: CardData[]; intro: string }) {
  const [sort, setSort] = useState<Sort>("need");
  const note = SORTS.find((s) => s.id === sort)!.note;
  // Your own ticks, read from this browser. The server never sees them.
  const [mine, setMine] = useState<Record<string, number>>({});
  useEffect(() => {
    const m: Record<string, number> = {};
    for (const g of [...seeds, ...live]) {
      try {
        const raw = localStorage.getItem(`runway:ticks:${g.slug}`);
        const n = raw ? (JSON.parse(raw) as string[]).length : 0;
        if (n) m[g.slug] = n;
      } catch {}
    }
    setMine(m);
  }, [seeds, live]);
  return (
    <>
      <section className="section" id="library">
        <div className="wrap">
          <div className="section-head">
            <h2>Library</h2>
            <p className="small muted">{intro}</p>
          </div>
          <div className="lensbar flat">
            <div className="seg" role="group" aria-label="Sort the library">
              <span className="lab">Compare by</span>
              {SORTS.map((s) => (
                <button key={s.id} type="button" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
            <p className="lens-line" aria-live="polite">
              {note}
            </p>
          </div>
          <div className="cards">
            {[...seeds].sort(by[sort]).map((g) => (
              <GuideCard key={g.slug} g={g} focus={sort} mine={mine[g.slug]} />
            ))}
          </div>
        </div>
      </section>

      {live.length ? (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <h2>Generated live</h2>
              <p className="small muted">The agent made these on request. The server audited each citation.</p>
            </div>
            <div className="cards">
              {[...live].sort(by[sort]).map((g) => (
                <GuideCard key={g.slug} g={g} focus={sort} mine={mine[g.slug]} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
