"use client";
import { useState } from "react";

export function CopyBar({ slug, name }: { slug: string; name: string }) {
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
  const md = async () => (await fetch(`/api/guides/${slug}?format=md`)).text();
  return (
    <div className="actions">
      <button className="btn-ghost" onClick={() => copy("link", window.location.href.split("#")[0])}>
        {done === "link" ? "Link copied" : "Copy link"}
      </button>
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
      <a className="btn-ghost" href={`/api/guides/${slug}`}>
        JSON
      </a>
      {done === "fail" ? <span className="small muted">Copy failed. Use the JSON link.</span> : null}
    </div>
  );
}
