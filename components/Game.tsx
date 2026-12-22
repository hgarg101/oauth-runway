"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Bucket, Round } from "@/lib/wait";

// "Guess the wait": five rounds on real guides. The answer is the approval wait in the guide.
// It teaches the one thing the library exists for: the wait is the number you cannot guess.

const LABEL: Record<Bucket, string> = { none: "No wait", days: "Days", weeks: "Weeks", months: "Months" };
const ORDER: Bucket[] = ["none", "days", "weeks", "months"];
const N = 5;
const KEY = "runway:game:best";

export function Game({ pool }: { pool: Round[] }) {
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Bucket[]>([]);
  const [best, setBest] = useState<number | null>(null);

  useEffect(() => {
    try {
      const b = localStorage.getItem(KEY);
      if (b !== null) setBest(Number(b));
    } catch {}
  }, []);

  const start = () => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, N);
    setRounds(shuffled);
    setI(0);
    setPicks([]);
  };

  const n = rounds?.length ?? Math.min(N, pool.length);
  const score = rounds ? picks.filter((p, k) => p === rounds[k].bucket).length : 0;
  const over = rounds !== null && picks.length === rounds.length && i >= rounds.length;

  useEffect(() => {
    if (!over) return;
    if (best === null || score > best) {
      setBest(score);
      try {
        localStorage.setItem(KEY, String(score));
      } catch {}
    }
  }, [over, score, best]);

  const r = rounds && i < rounds.length ? rounds[i] : null;
  const picked = r ? picks[i] : undefined;

  return (
    <div className="game">
      <div className="game-head">
        <span className="lab">Guess the wait · {n} rounds</span>
        <span className="dots" aria-hidden="true">
          {Array.from({ length: n }, (_, k) => (
            <i key={k} className={rounds && picks[k] ? (picks[k] === rounds[k].bucket ? "ok" : "no") : rounds && k === i ? "now" : ""} />
          ))}
        </span>
      </div>
      <div className="game-body">
        {!rounds ? (
          <>
            <p className="game-q">You read the OAuth docs. Can you guess how long the provider makes you wait?</p>
            <p className="muted" style={{ marginTop: 8 }}>
              Each answer is the approval wait in a real guide from this library.
              {best !== null ? ` Your best: ${best} of ${n}.` : ""}
            </p>
            <div className="game-foot">
              <button type="button" className="btn" onClick={start}>
                Start round 1
              </button>
            </div>
          </>
        ) : over ? (
          <div aria-live="polite">
            <p className="lab">Your score</p>
            <p className="game-score">
              {score} of {n}
            </p>
            <p style={{ marginTop: 8 }}>
              {score === n
                ? "A clean run. You have filed a few of these forms."
                : score >= 3
                  ? "Close. The misses are the ones that cost a quarter."
                  : "Most people guess short. The guides exist for that reason."}
              {best !== null ? ` Best in this browser: ${Math.max(best, score)} of ${n}.` : ""}
            </p>
            <div className="game-foot">
              <button type="button" className="btn" onClick={start}>
                Play again
              </button>
              <a className="btn-ghost" href="#library">
                Open the library
              </a>
            </div>
          </div>
        ) : r ? (
          <>
            <p className="lab">
              Round {i + 1} of {n}
            </p>
            <p className="game-q" style={{ marginTop: 6 }}>
              Your app must be open to any user. How long does <mark>{r.name}</mark> make you wait for approval?
            </p>
            <div className="game-opts" role="group" aria-label="Your guess">
              {ORDER.map((b) => (
                <button
                  key={b}
                  type="button"
                  disabled={picked !== undefined}
                  className={picked === undefined ? "" : b === r.bucket ? "right" : b === picked ? "wrong" : ""}
                  onClick={() => setPicks([...picks, b])}
                >
                  {picked !== undefined && b === r.bucket ? "✓ " : picked === b && b !== r.bucket ? "✕ " : ""}
                  {LABEL[b]}
                </button>
              ))}
            </div>
            {picked !== undefined ? (
              <>
                <div className={`game-res ${picked === r.bucket ? "" : "miss"}`} role="status">
                  <b>
                    {picked === r.bucket ? "✓ Correct." : "✕ Not this time."} {r.name}: {r.wait.replace("*", "")}
                  </b>
                  <p>{r.verdict}</p>
                </div>
                <div className="game-foot">
                  <button type="button" className="btn" onClick={() => setI(i + 1)}>
                    {i + 1 < n ? `Next: round ${i + 2}` : "See my score"}
                  </button>
                  <Link className="btn-ghost" href={`/g/${r.slug}`}>
                    Read the {r.name} guide
                  </Link>
                </div>
              </>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
