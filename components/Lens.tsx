"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { EvidenceLevel, Phase } from "@/lib/schema";
import { Ev, WhoBadge } from "./bits";

// Three ways to read one guide, plus the reader's own ticks.
// Perspective: whose steps to show. Proof: which evidence level to keep in focus.
// Ticks live in the browser only (localStorage). Nothing is sent to the server.

export type LensName = "all" | "you" | "agent" | "plan";
type Ctx = {
  lens: LensName;
  setLens: (l: LensName) => void;
  proof: EvidenceLevel | null;
  setProof: (p: EvidenceLevel | null) => void;
  done: Set<string>;
  toggle: (id: string) => void;
  reset: () => void;
};
const LensCtx = createContext<Ctx | null>(null);
const useLens = () => {
  const c = useContext(LensCtx);
  if (!c) throw new Error("LensRoot is missing");
  return c;
};

export function LensRoot({ slug, children }: { slug: string; children: React.ReactNode }) {
  const key = `runway:ticks:${slug}`;
  const [lens, setLens] = useState<LensName>("all");
  const [proof, setProof] = useState<EvidenceLevel | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setDone(new Set(JSON.parse(raw) as string[]));
    } catch {}
  }, [key]);

  // Functional updates, so several quick ticks never overwrite each other.
  const change = useCallback(
    (fn: (prev: Set<string>) => Set<string>) =>
      setDone((prev) => {
        const next = fn(prev);
        try {
          localStorage.setItem(key, JSON.stringify([...next]));
        } catch {}
        return next;
      }),
    [key],
  );
  const toggle = useCallback(
    (id: string) =>
      change((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [change],
  );
  const reset = useCallback(() => change(() => new Set()), [change]);
  const value = useMemo(() => ({ lens, setLens, proof, setProof, done, toggle, reset }), [lens, proof, done, toggle, reset]);

  return (
    <LensCtx.Provider value={value}>
      <div className="wrap" data-lens={lens} data-proof={proof ?? "all"}>
        {children}
      </div>
    </LensCtx.Provider>
  );
}

const LENSES: { id: LensName; label: string }[] = [
  { id: "all", label: "Full guide" },
  { id: "you", label: "Developer" },
  { id: "agent", label: "Agent" },
  { id: "plan", label: "Timeline" },
];

export function LensBar({ counts, plan }: { counts: { agent: number; both: number; human: number }; plan: string }) {
  const { lens, setLens } = useLens();
  const total = counts.agent + counts.both + counts.human;
  const line: Record<LensName, string> = {
    all: `${total} steps. An agent does ${counts.agent} alone and prepares ${counts.both} more. ${counts.human} need you.`,
    you: `Your part: ${counts.human + counts.both} of ${total} steps. ${counts.human} are yours alone. Agent-only steps are faded.`,
    agent: `The agent's part: ${counts.agent + counts.both} of ${total} steps. It prepares ${counts.both} of them for you to confirm. Your steps are faded.`,
    plan: plan,
  };
  return (
    <div className="lensbar">
      <div className="seg" role="group" aria-label="Read this guide as">
        <span className="lab">Read as</span>
        {LENSES.map((l) => (
          <button key={l.id} type="button" aria-pressed={lens === l.id} onClick={() => setLens(l.id)}>
            {l.label}
          </button>
        ))}
      </div>
      <p className="lens-line" aria-live="polite">
        {line[lens]}
      </p>
    </div>
  );
}

const PROOF: { id: EvidenceLevel; label: string }[] = [
  { id: "tested", label: "Probed" },
  { id: "documented", label: "Documented" },
  { id: "community", label: "Community" },
  { id: "inferred", label: "Estimate" },
];

export function ProofFilter({ counts }: { counts: Record<EvidenceLevel, number> }) {
  const { proof, setProof } = useLens();
  return (
    <span className="proof" role="group" aria-label="Show claims by proof level">
      {PROOF.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`ev ${p.id}`}
          aria-pressed={proof === p.id}
          disabled={!counts[p.id]}
          onClick={() => setProof(proof === p.id ? null : p.id)}
          title={proof === p.id ? "Show all claims again" : `Keep only ${p.label} claims in focus`}
        >
          {p.label} {counts[p.id]}
        </button>
      ))}
    </span>
  );
}

// Where the reader stands with the provider. Stored in this browser only.
type Stage = "none" | "building" | "submitted" | "approved";
const STAGES: { id: Stage; label: string }[] = [
  { id: "none", label: "Not started" },
  { id: "building", label: "In the console" },
  { id: "submitted", label: "Submitted" },
  { id: "approved", label: "Approved" },
];

export function StatusTracker({ slug, wait, needsReview }: { slug: string; wait: string; needsReview: boolean }) {
  const key = `runway:status:${slug}`;
  const [st, setSt] = useState<{ stage: Stage; at?: string }>({ stage: "none" });
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    try {
      const raw = localStorage.getItem(key);
      if (raw) setSt(JSON.parse(raw));
    } catch {}
  }, [key]);
  const set = (stage: Stage) => {
    const next = { stage, at: stage === "submitted" ? (st.stage === "submitted" && st.at ? st.at : new Date().toISOString().slice(0, 10)) : st.at };
    setSt(next);
    try {
      if (stage === "none") localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };
  const days = st.at && now ? Math.max(0, Math.floor((now - new Date(st.at).getTime()) / 86400000)) : 0;
  const line: Record<Stage, string> = {
    none: "Set this when you start, so the page remembers where you are.",
    building: "You are in the provider's console. Tick steps below as you finish them.",
    submitted: needsReview
      ? `Submitted on ${st.at}. Day ${days + 1} of the wait. This guide's figure: ${wait.replace("*", "")}. Past that, use the blockers section to escalate.`
      : `Submitted on ${st.at}. This guide found no provider review for the common path, so you should not be waiting. Check the blockers section.`,
    approved: st.at ? `Approved. You submitted on ${st.at}. Finish the Composio auth config below.` : "Approved. Finish the Composio auth config below.",
  };
  return (
    <div className="lensbar status">
      <div className="seg" role="group" aria-label="Where you are with the provider">
        <span className="lab">Where are you</span>
        {STAGES.map((x) => (
          <button key={x.id} type="button" aria-pressed={st.stage === x.id} onClick={() => set(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <p className="lens-line" aria-live="polite">
        {line[st.stage]}
      </p>
    </div>
  );
}

const isWait = (w: string) => !/^(none|no wait|0|n\/a)/i.test(w.trim());

export function Path({ phases, wait }: { phases: Phase[]; wait: string }) {
  const { done, toggle, reset } = useLens();
  const ids = phases.flatMap((p, i) => p.steps.map((_, j) => `${i}.${j}`));
  const nDone = ids.filter((id) => done.has(id)).length;
  const total = ids.length;
  const pct = total ? Math.round((nDone / total) * 100) : 0;
  const complete = total > 0 && nDone === total;

  // Checkpoint toast: fires when the last step of a phase gets its tick.
  const phaseDoneCount = phases.filter((p, i) => p.steps.length > 0 && p.steps.every((_, j) => done.has(`${i}.${j}`))).length;
  const [toast, setToast] = useState<string | null>(null);
  const lastTick = useRef<string | null>(null);
  const tick = (id: string) => {
    lastTick.current = done.has(id) ? null : id;
    toggle(id);
  };
  useEffect(() => {
    const id = lastTick.current;
    if (!id) return;
    lastTick.current = null;
    const pi = Number(id.split(".")[0]);
    const p = phases[pi];
    if (p && p.steps.every((_, j) => done.has(`${pi}.${j}`))) {
      setToast(`Checkpoint ${pi + 1} of ${phases.length} cleared: ${p.title}`);
      const t = setTimeout(() => setToast(null), 3200);
      return () => clearTimeout(t);
    }
  }, [done, phases]);

  return (
    <>
      <div className="progress" aria-live="polite">
        <div className="progress-top">
          <b>
            {nDone} of {total} steps done
          </b>
          {nDone ? (
            <button type="button" className="linkbtn" onClick={reset}>
              Clear ticks
            </button>
          ) : (
            <span className="small muted">Tick a step when you finish it. Ticks stay in this browser.</span>
          )}
        </div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={nDone} aria-label="Steps done">
          <i style={{ width: `${pct}%` }} />
        </div>
        <div className="marks" aria-hidden="true">
          {phases.map((p, i) => (
            <span key={i} style={{ flex: Math.max(1, p.steps.length) }} className={p.steps.length > 0 && p.steps.every((_, j) => done.has(`${i}.${j}`)) ? "hit" : ""}>
              {i + 1} {p.title}
            </span>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 6 }}>
          {phaseDoneCount} of {phases.length} checkpoints cleared.
        </p>
      </div>
      {toast ? (
        <div className="toast" role="status">
          <span className="lab">✓ Checkpoint</span>
          {toast.replace(/^Checkpoint /, "")}
        </div>
      ) : null}

      {phases.map((p, i) => {
        const phaseDone = p.steps.length > 0 && p.steps.every((_, j) => done.has(`${i}.${j}`));
        return (
          <div className={`phase ${p.required === "conditional" ? "cond" : ""} ${phaseDone ? "phase-done" : ""}`} key={p.id + i} id={`phase-${i + 1}`}>
            <div className="phase-head">
              <span className="phase-num" aria-label={phaseDone ? `Phase ${i + 1}, done` : `Phase ${i + 1}`}>
                {phaseDone ? "✓" : i + 1}
              </span>
              <div className="phase-main">
                <h3>{p.title}</h3>
                <div className="phase-chips">
                  <span className="t-chip">
                    <b>Work:</b> {p.effort}
                  </span>
                  <span className={`t-chip ${isWait(p.wait) ? "waiting" : ""}`}>
                    <b>Wait:</b> {p.wait}
                  </span>
                  <span className="t-chip count">
                    {p.steps.filter((_, j) => done.has(`${i}.${j}`)).length}/{p.steps.length} done
                  </span>
                </div>
                {p.required === "conditional" ? (
                  <p className="cond-note">
                    <b>Only if:</b> {p.condition ?? "see the steps"}
                  </p>
                ) : null}
              </div>
            </div>
            <ol className="steps">
              {p.steps.map((s, j) => {
                const id = `${i}.${j}`;
                const on = done.has(id);
                return (
                  <li key={j} data-who={s.who} data-level={s.evidence.level} className={on ? "on" : ""}>
                    <button type="button" className="chk" aria-pressed={on} aria-label={on ? "Mark step as not done" : "Mark step as done"} onClick={() => tick(id)}>
                      <span aria-hidden="true">{on ? "✓" : ""}</span>
                    </button>
                    <WhoBadge who={s.who} />
                    <div className="step-text">
                      <span className="t">{s.text}</span>
                      {s.whyHuman ? <span className="why">{s.whyHuman}</span> : null}
                      <div>
                        <Ev e={s.evidence} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}

      {complete ? (
        <div className="finish" role="status">
          <span className="finish-mark" aria-hidden="true">
            ✓
          </span>
          <div>
            <b>
              Path complete: {total} of {total} steps.
            </b>
            <p>{isWait(wait) ? `The provider's wait still applies: ${wait}.` : "No provider wait stands between you and your users."}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
