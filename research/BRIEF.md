# Research brief: OAuth app setup guide for one provider

Reader: a developer who builds an AI agent product. Their end users must connect their own accounts of this app through OAuth. So the developer must register THEIR OWN OAuth app (client ID and secret) with the provider, and possibly get it approved, before any outside user can connect. They want to know: how hard, how long, what it costs, what blocks approval, what an agent can do for them, and where a human must take over.

## What to do
1. Read the provider's OFFICIAL developer docs and policy pages with web search and web fetch. Prefer official pages. Use community sources (forums, GitHub issues, blog posts, Reddit, Stack Overflow) only for real-world timelines and rejection reasons, and label them as community.
2. Run safe, read-only probes with curl (no login, no account creation, no secrets). Examples:
   - GET the OpenID or OAuth discovery document (/.well-known/openid-configuration, /.well-known/oauth-authorization-server).
   - GET the authorize URL with a fake client_id and see how the provider answers (status code, error text, redirect to login).
   - POST to the token URL with fake values and record the error shape.
   - Check if a dynamic client registration endpoint exists.
   - Check if the developer portal's app creation page needs a login (status code or redirect only).
   Record each probe exactly: the request, the status code, the key observation. Do not invent probes. If a probe fails or is blocked, record that as the result.
3. Write the guide as ONE JSON file that matches the TypeScript `Guide` interface in lib/schema.ts (read that file first; follow every field and comment).

## Rules for evidence (strict)
- Every step, requirement, gotcha, blocker and the time block has `evidence: {level, refs}`. `refs` holds ids from `sources` (s1, s2...) or `probes` (p1...).
- "tested" only when one of your probes shows it. "documented" only when you read it on the provider's own page in this session. "community" for third-party pages. "inferred" when you reason without a direct source (refs may be empty).
- Never state a review duration as fact unless a source gives it. Say whose number it is. If official and community numbers differ, give both in the text.
- Put everything you could not confirm in `uncertain` in specific words. Put anything you first believed and a source corrected in `corrections`.
- Check today's rules, not old ones. Today is 22 Dec 2026. Providers changed a lot in 2024-2026. If a page is dated or looks stale, say so.
- sources: real URLs you fetched in this session only. accessed = "2026-12-22". 6 to 14 sources.

## Content rules
- Think of the path in phases: create the app, configure (redirect URI, scopes, consent screen), test with your own account, pass review or verification (if any), launch to outside users. Mark each phase `always` or `conditional` and give the trigger.
- `who`: "agent" = a coding or browser agent can do it with no human secret or decision (write config, draft the privacy policy text, fill form fields, record a demo script, run the OAuth test). "human" = needs login with 2FA, payment, legal acceptance, company documents, identity checks, or a business decision. "both" = agent prepares, human approves or clicks.
- Cover: scope or permission tiers and which ones trigger review; user caps or token expiry in test mode; redirect URI rules; refresh token behaviour; rate-limit differences between approved and unapproved apps; fees; need for a company, domain, privacy policy, demo video, security assessment; what happens yearly (re-verification).
- The redirect URI the developer registers when they use Composio is shown in the Composio dashboard; a documented value is https://backend.composio.dev/api/v3/toolkits/auth/callback. Mention it in the configure phase as an example only.
- Writing style: plain, short sentences (max about 20 words), active voice, one idea per sentence, no em dashes, no hype words. Numbers over adjectives.
- Size: 4 to 6 phases, 3 to 7 steps each; 4 to 8 requirements; 4 to 8 gotchas; 3 to 6 blockers; 4 to 7 lines each for agentCan and humanMust.
- generatedBy = "seed-research". generatedAt = "2026-12-22".

## Output
Write valid JSON (no comments, no trailing commas) to the path given in your task. Validate it with: node -e "JSON.parse(require('fs').readFileSync('<path>','utf8'));console.log('ok')"
Then reply with a 10-line summary: difficulty, gate, time numbers, the 3 most surprising findings, what you probed, what stayed uncertain.
