"use client";
import { useState } from "react";
import type { Guide } from "@/lib/schema";
import { guideToMarkdown } from "@/lib/markdown";

// `guide` is passed for an unsaved live guide: the server has no copy, so the text is built in the browser.
export function CopyBar({ slug, name, guide }: { slug: string; name: string; guide?: Guide }) {
  const [done, setDone] = useState("");
  const flash = (k: string) => {
    setDone(k);
    setTimeout(() => setDone(""), 1800);
  };
  const copy = async (k: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flash(k);
    } catch {
      flash("fail");
    }
  };
  const md = async () => (guide ? guideToMarkdown(guide) : (await fetch(`/api/guides/${slug}?format=md`)).text());
  return (
    <div className="actions">
      {guide ? null : (
        <button className="btn-ghost" onClick={() => copy("link", window.location.href.split("#")[0])}>
          {done === "link" ? "Link copied" : "Copy link"}
        </button>
      )}
      <button className="btn-ghost" onClick={async () => copy("md", await md())}>
        {done === "md" ? "Markdown copied" : "Copy as Markdown"}
      </button>
      <button
        className="btn-ghost"
        onClick={async () =>
          copy(
            "agent",
            `You are helping me set up my own OAuth app for ${name}. Follow the guide below.\n` +
              `Do every step marked AGENT yourself. For steps marked YOU or AGENT + YOU, prepare everything, then stop and tell me exactly what to click or decide.\n` +
              `Never ask me to paste a secret into chat. Claims tagged "inferred" or listed under "Not verified" may be wrong: check them on the provider's page before you rely on them.\n\n` +
              (await md()),
          )
        }
      >
        {done === "agent" ? "Agent brief copied" : "Copy brief for my agent"}
      </button>
      {guide ? (
        <button className="btn-ghost" onClick={() => copy("json", JSON.stringify(guide, null, 2))}>
          {done === "json" ? "JSON copied" : "Copy JSON"}
        </button>
      ) : (
        <a className="btn-ghost" href={`/api/guides/${slug}`}>
          JSON
        </a>
      )}
      {done === "fail" ? <span className="small muted">Copy failed. Use the JSON link.</span> : null}
    </div>
  );
}
