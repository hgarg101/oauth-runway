// Backfill: read each guide's Composio toolkit page and store the facts on the guide.
// Run: npx tsx scripts/composio-facts.ts
import fs from "node:fs";
import path from "node:path";
import { hasOAuth, toolkitSlug } from "../lib/composio";
import { toolkitFacts } from "../lib/composio-server";

(async () => {
  for (const dir of ["data/guides", "data/live-examples"]) {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const p = path.join(dir, f);
      const g = JSON.parse(fs.readFileSync(p, "utf8"));
      const facts = (await toolkitFacts(g.slug)) ?? (await toolkitFacts(toolkitSlug(g.name)));
      g.composio = facts;
      if (facts) g.composioManaged = hasOAuth(facts) ? facts.managed === "yes" : null;
      fs.writeFileSync(p, JSON.stringify(g, null, 2) + "\n");
      console.log(g.slug.padEnd(12), facts ? `${facts.authSchemes.join(",")} | managed ${facts.managed} | ${facts.redirectUri ?? "no uri on page"}` : "no toolkit page");
    }
  }
})();
