// Run the live agent from the terminal: npx tsx --env-file=.env.local scripts/run-live.ts "Calendly"
import { runGuideAgent } from "../lib/agent";
import { saveGuide } from "../lib/store";

const q = process.argv[2] || "Calendly";
(async () => {
  const t = Date.now();
  const g = await runGuideAgent(q, (e) => {
    const s = JSON.stringify(e);
    console.log(s.length > 420 ? s.slice(0, 420) + "…" : s);
  });
  if (g) {
    if (!process.argv.includes("--dry")) await saveGuide(g);
    console.log(`\nSAVED ${g.slug} in ${Math.round((Date.now() - t) / 1000)} s | difficulty ${g.difficulty} | gate ${g.gate}`);
    console.log(g.verdict);
    console.log(JSON.stringify(g.glance), JSON.stringify(g.audit));
  } else process.exitCode = 1;
})();
