"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Guide } from "@/lib/schema";
import { GuideView } from "@/components/GuideView";

// A guide the live agent just made, when the server has no shared storage to save it.
// It lives in this browser tab only. LiveRun puts it in sessionStorage.
export default function LiveGuide() {
  const [g, setG] = useState<Guide | null | undefined>(undefined);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("runway:live");
      setG(raw ? (JSON.parse(raw) as Guide) : null);
    } catch {
      setG(null);
    }
  }, []);
  if (g === undefined) return <p className="muted">Loading the guide.</p>;
  if (g === null)
    return (
      <section>
        <h1>No live guide in this tab</h1>
        <p>
          A live guide stays in the tab that made it. <Link href="/">Start a new run</Link>.
        </p>
      </section>
    );
  return (
    <>
      <p className="notice">
        This guide was made a moment ago and is kept in this browser tab only. Use the copy buttons to keep it.
      </p>
      <GuideView g={g} unsaved />
    </>
  );
}
