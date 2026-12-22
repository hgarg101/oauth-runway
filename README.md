# OAuth Runway

**How long until your users can connect that app?**

A developer who builds an AI agent wants their users to connect an app. Before launch they may need their own OAuth app with the provider, and the provider may need to approve it. OAuth Runway gives one guide per app that answers four questions:

1. How hard is it to get my OAuth app ready?
2. How much time and effort, and how much of that is waiting for approval?
3. Which requirements and nuances can hurt me?
4. What can an agent do for me, and where must I take over?

Take-home for Composio, APM Integrations.

- Live link: https://oauth-runway-eight.vercel.app
- Source: https://github.com/hgarg101/oauth-runway
- Stack: Next.js 16 (App Router), TypeScript, Mistral API for the live agent, no database

## What is in it

| Part | Where | What it does |
|---|---|---|
| Library | `/` | 8 researched guides, easiest first, with the four headline numbers on each card |
| Guide | `/g/[slug]` | Verdict, time and cost, phased steps with an owner per step, blockers, requirements, nuances, OAuth facts, probe log, open points, corrections, sources |
| Live generation | `/new?q=...` | Type any app name or website. An agent researches it and writes the guide while you watch. On the live site the guide opens in your browser tab (see limitations) |
| How we check | `/method` | What was tested, what a second agent re-checked, what it corrected, what is still open |
| Share and hand-off | buttons on each guide | Copy link, copy as Markdown, copy a brief for your own coding agent, JSON at `/api/guides/[slug]` |

The 8 seed apps were picked for different setup problems:

| App | Problem it shows | Gate |
|---|---|---|
| GitHub | No provider review, but each customer org owner must approve or install | none |
| Notion | Self-serve; the only review is an optional listing | none |
| Slack | Self-serve to ship, but useful rate limits sit behind Marketplace review | conditional |
| Salesforce | No review, but you must package the app and each customer admin installs it | conditional |
| Gmail | Restricted scopes: verification plus a paid yearly security assessment | required |
| LinkedIn | Product-by-product access, legal entity checks, two reviews, no refresh tokens for most apps | conditional |
| Zoom | Marketplace review before any outside user can connect | required |
| DocuSign | Not Composio-managed; paid production account and a Go-Live promotion | partner gated |

## Run it

```bash
npm install
cp .env.example .env.local   # then set MISTRAL_API_KEY
npm run dev                  # http://localhost:3456
npm run check                # structural check of every seed guide
npx tsx --env-file=.env.local scripts/run-live.ts "Calendly"   # run the live agent in the terminal
```

The library, the guide pages and `/method` work with no key. Only live generation needs a model key: `MISTRAL_API_KEY` (tested) or `ANTHROPIC_API_KEY` (see limitations).

Deploy: import the repo in Vercel, set `MISTRAL_API_KEY`, and add a Vercel Blob store (it sets `BLOB_READ_WRITE_TOKEN`) so that generated guides keep their URL. Without Blob, generated guides are saved to local disk (`data/generated`), which does not last on serverless.

## Key decisions

**1. The guide answers "when can I launch", not "how does OAuth work".**
Composio's docs taught me this. Composio already supplies a managed OAuth app for 159 of 1,089 OAuth toolkits. A developer moves to their own app for their name on the consent screen, their own rate limits or extra scopes. For the other 930 toolkits there is no managed app, so they start there. At that moment the developer knows OAuth. The open question is the calendar: one hour, or six weeks of waiting for a review? So each guide leads with four numbers (first token, open to any user, approval wait, cost) and one sentence a developer can repeat to their manager.

**2. Work and waiting are separate numbers.**
"2 months" for Gmail is 3-6 days of work and 6+ weeks of waiting. Each phase shows `Work` and `Wait` apart, so a team can start the long wait first and build in parallel.

**3. Every step has an owner: Agent, You, or Both.**
The brief asks what an agent can do and where the human takes over. I made that a field on every step, with the reason when a human is needed (login with 2FA, payment, legal acceptance, identity check, business decision). The "Copy brief for my agent" button turns the guide into instructions a coding agent can follow, with the hand-off rule built in.

**4. Every claim carries its evidence, and the server checks it.**
Four levels: `tested` (an agent ran the request), `documented` (the provider's own page), `community` (third party), `inferred` (estimate). In a live run the model cannot grade itself:
- The server runs the probes and keeps the log. The model cannot write a probe result.
- The server records the pages the agent opened. If a `documented` claim cites pages the agent did not open, the server lowers it and the badge shows that.
- Every evidence reference must match a real source or probe id. If one does not, the server rejects the draft and the agent fixes it.

**5. "Attempt as much setup as practical" became read-only probes.**
An agent cannot create a provider account in good faith: that needs a human identity, 2FA and terms acceptance. Without an account, an agent can still put real questions to the provider's public endpoints. It fetches the discovery document, calls the authorize URL with a fake client id, posts fake values to the token URL, tries a registration path, and sees if the console needs a login. Later I did one full setup with a human (see "First-hand test"). The probes gave 65 tested facts across the 8 guides (for example: Notion's hosted MCP server supports dynamic client registration; LinkedIn's discovery document lists no PKCE methods; Salesforce advertises a registration endpoint that answers 401).

**6. A second agent re-checks a sample, and the corrections stay visible.**
For 4 guides a separate agent picked the claims that hurt most if wrong, opened the sources again and re-ran probes. Result: 38 claims checked, 30 confirmed, 7 corrected, 1 could not be verified. Examples of what it fixed:
- LinkedIn: "Community Management API must be the only product on the app" is true only for the first request, not forever.
- Slack: the Marketplace minimum counts installed active workspaces, and two Slack pages word the rule differently.
- Gmail: a scope mismatch causes rejection, not the unverified-app screen.

Research corrected my own brief twice: the DocuSign "20 API calls before Go-Live" rule was removed in October 2025, and Composio's redirect URI differs between a legacy page and the toolkit pages. `/method` shows all of it. Each guide has "Not verified" and "Corrected during research" sections.

**7. One schema for seed guides, live guides, Markdown and JSON.**
The library, the live agent's `submit_guide` tool, the page, the Markdown export and the JSON API all read `lib/schema.ts`. Reaching 100 apps then means running the same pipeline 92 more times.

**8. Own agent loop, plain function calling, not a hosted agent.**
The loop is about 200 lines (`lib/agent-mistral.ts`). I host it for two reasons. The page shows each search, page and probe to the user as it happens. The server audits citations before it saves. The agent has four tools: `web_search` (Mistral's built-in search; the server keeps only the raw results), `open_page` (our server fetches the page, so the "opened" log is exact), `http_probe` and `submit_guide`.

**9. Composio's answer comes first, and the server reads it.**
A Composio developer's first question is "do I need my own app at all?". Composio's toolkit page answers it: auth schemes, managed OAuth app yes or no, and the redirect URI to register. The server fetches that page (`lib/composio.ts`) before the model starts. Each guide opens with one of three verdicts: managed app exists (you can skip this today), own app required, or no OAuth app (API key). Each guide ends with the exact redirect URI, a copy-ready `POST /api/v3.1/auth_configs` body, the session line that uses the config, and what breaks on day two. The library sorts "own app required" first.

**10. An outside review changed the build.**
I gave the brief and my solution to a second research agent and asked it to judge as a strict Composio reviewer. It scored the first version 6 of 10. Its three main points were correct, so I fixed them:

| Review finding | What I changed |
|---|---|
| The guide never used Composio's own objects | Decision 9: verdict banner, auth config body, two-URL explainer, day-two list |
| 7 of 8 library apps already have a managed app | Guides say so in the first box; "own app required" sorts first; more such apps added from live runs |
| The agent wrote an OAuth guide for Tavily, an API-key app | The server reads the toolkit's auth schemes first; the guide opens with "No OAuth app" |
| "Tested" read as "someone walked the console" | Renamed to "Probed", with the limit stated in the legend |
| A composite readiness score would be an opinion | Not built. Progress is a count of steps you ticked |

A second research pass listed the problems developers report. Three of its points shaped the build. Developers complain about silence more than slowness, so each guide has a "Where are you" tracker that counts the days since you submitted against the guide's wait figure. Reported waits run longer than provider figures, so the agent gives both and labels each. Review rules change within months, so each guide shows a freshness window by gate: 30 days for gated apps, 60 for conditional review, 90 for open ones.

The last finding was that no real provider app had been created end to end. I then did it for GitHub with a human login. See "First-hand test" below.

## Three ways to read a guide

A developer and an agent want different things from the same guide. So the guide page has a "Read as" switch.

| View | What changes |
|---|---|
| Developer | Fades the agent-only steps and counts your part ("21 of 30 steps") |
| Agent | Fades the human-only steps and counts what you can hand off |
| Timeline | Hides step detail. Shows phases, work, wait, cost and blockers |
| Proof chips | Click Probed, Documented, Community or Estimate to keep only those claims in focus |

The library has a "Compare by" switch: easiest first, least work for you, or strongest proof. Kroger drops to the bottom on proof (28% of claims tested or documented), which is the honest place for it.

**Progress, kept small on purpose.** You tick steps as you finish them. A bar fills, each phase shows a count, and a finished phase gets a tick. Ticks stay in your browser (`localStorage`); the server stores nothing. The bar has one checkpoint per phase, and a short note appears when you clear one. Library cards show your own progress. I left out streaks, points, badges and a readiness score. Streaks reward a daily habit, and an OAuth setup is a job you do once. A readiness score would claim a chance of approval that public docs cannot support.

**Guess the wait.** The home page has a five-round game. It names an app and asks how long the provider makes you wait: none, days, weeks or months. Each answer is the approval wait in a real guide, with a link to it. It teaches the one point the library exists for: you can guess the OAuth flow, but not the wait.

## Writing check

`npm run slop` scans the text a reader sees: this README, the UI copy, the 8 seed guides, the 9 live examples and the verification notes. The rules come from [hardikpandya/stop-slop](https://github.com/hardikpandya/stop-slop) (MIT): no em dashes, no throat-clearing openers, no negate-then-correct contrasts, no empty adverbs, no hype words. The first run found 7 hits in 28 files. I fixed them, and `npm run check` now fails if one comes back. The live agent's prompt carries the same rules.

## How the live agent works

```
POST /api/generate {query}
  -> already in the library? return it
  -> agent loop (lib/agent-mistral.ts, mistral-large-latest)
       web_search   find provider docs                 -> seen, not yet proof
       open_page    read the page on our server        -> documented / community
       http_probe   real HTTPS request, fake values    -> tested   (lib/probe.ts)
       submit_guide structured guide                   -> validated with zod (lib/validate.ts)
  -> server audit: attach real probe log, mark which sources were opened, lower unsupported claims
  -> save (Vercel Blob or disk) -> /g/[slug]
```

A live run is a job. The page starts it, then asks for new events every 2 seconds, so the reviewer sees each search, each page and each probe as it happens.

Live runs I tested (22 Dec 2026, all outside the seed library; 9 are saved in `data/live-examples/`):

| Input | Time | Pages opened | Probes | Result |
|---|---|---|---|---|
| Calendly | 135 s | 7 | 8 | Self-serve, PKCE required; a probe found a dynamic client registration endpoint |
| Xero | 126 s | 9 | 5 | Free to start, certification needed to scale |
| linear.app (URL input) | 106 s | 6 | 6 | Self-serve, workspace admins can gate installs |
| Kroger | 156 s | 7 | 8 | Public APIs self-serve, partner APIs need a contract |
| Tavily | 90 s | 7 | 6 | Opens with "No OAuth app needed": Composio lists it as API_KEY |
| Shopify | 158 s | 10 | 6 | Per-shop authorize URL written as `{shop}.myshopify.com`; own app required |
| HubSpot | 130 s | 10 | 6 | Managed app exists; own app is capped at 25 installs until listed |
| Microsoft Outlook | about 130 s | 7 | 5 | Names the tenant choice (multitenant) and publisher verification |
| Twitter | 112 s | 4 | 5 | Own app required; no review, but paid API credits |

On the first Xero run the audit earned its place. Xero's docs need JavaScript, the agent opened 1 page, and the server lowered 34 claims from Documented. After I added a fallback page reader, the same run opened 9 of 9 sources and no claim was lowered.

Probe safety: HTTPS only, port 443 only, public hosts only (private and local addresses refused after DNS lookup), redirects not followed, no credentials, 8 probes per run, 9 s timeout.

## What broke in production, and the fix

The first deploy streamed a run over one 2-minute connection. On Vercel about half of those runs were cut off, with no server error. Three things were wrong, and I found them in this order:

1. **Regex text conversion.** Lazy regexes over a whole page can backtrack for minutes. The converter is now one pass (`htmlToText`).
2. **`fetch` timeouts.** Runs died about 12 seconds after a page open, which is the page timeout. Every outgoing request now goes through a plain HTTPS client with a safe timeout and a size cap (`lib/http.ts`).
3. **One long stream.** Even a plain one-line-per-second test stream stalled on Vercel. The run is now a job that continues after the response, and the page polls (`app/api/generate/route.ts`).

Vercel sometimes routes a poll to a second server instance that does not know the run. The page keeps polling and reaches the first instance again. I ran this design 8 times on Vercel. 7 finished, and one of those rode through 19 such misses. The eighth was counted as lost by an early test poller that gave up after 3 misses, before I knew runs recover. Before submitting I ran 3 more. 2 finished in 127 s and 134 s with no misses. One lost its job after 27 events, right after a new deploy. So expect about 1 run in 5 to need a second try. Shared storage for run state would remove this. I have not added it.

## First-hand test: one real GitHub app

On 22 Dec 2026 I ran the GitHub guide for real, with a browser agent and me as the human.

| Step | Who did it | Result |
|---|---|---|
| Sign in to GitHub and Composio | Human | Agent never saw a password |
| Register the OAuth app (name, homepage, 2 redirect URIs) | Agent | Created at once, no review, under 2 minutes |
| Generate the client secret and paste it into Composio | Human | Agent never saw the secret |
| Create the Composio auth config with own credentials | Agent | `ac_` ID at once, management "Custom", free plan |
| Approve GitHub's consent screen | Human | One screen, `user` scope only |
| Check the connected account | Agent | Status **Active** |

The human did 3 things: sign in, handle the secret, approve consent. This matches the guide's split.

What the real run taught me, now in the GitHub guide as probes p10 to p12:

- **Composio sends the v1 callback in practice.** The dashboard form and the authorize request both used `api/v1/auth-apps/add`. The docs name the v3 URL. A developer who registers only v3 would get a redirect mismatch.
- **GitHub takes up to 10 redirect URIs**, so the safe fix is to register both.
- **Composio preselects 7 scopes** on an own-app config, including `repo` and `workflow`. I kept only `user`.
- **"Expire user access tokens" is on by default** for a new app, as the guide says.

Not tested: a tool call, a token refresh, a GitHub App, and an organization with access restrictions.

## Limitations

- On the live site a generated guide is not saved on the server. It opens from your browser tab at `/live`, with copy buttons for Markdown and JSON. A Vercel Blob store (`BLOB_READ_WRITE_TOKEN`) turns saving on.
- **One real app was created (GitHub), and nothing was sent for review.** For the other guides, console steps are documented, not tested. No review time is first-hand. Review times are the provider's stated numbers or community reports, and the guide says which.
- **Guides age.** Providers changed their rules in 2025-2026 (GitHub token expiry, Slack rate limits, Salesforce External Client Apps). Each guide shows its research date. A real product needs a re-check schedule and a "this changed" diff.
- **The independent check covered 4 of 8 guides and about 9 claims each.** The other 4 guides had one research pass only.
- **The Claude version of the agent (`lib/agent.ts`) was never run.** It is in the repo and type-checks, but all live tests used Mistral. Treat it as unverified.
- **Pages that need JavaScript go through a public reader service** (`r.jina.ai`) as a fallback. Only public doc URLs are sent. Set `GUIDE_READER=off` to disable it.
- **Live runs are single-pass.** The live agent has about 3 minutes and no second checker. The server audit catches unsupported citations, not wrong reading of a page it did open.
- **The model can still misjudge "who".** Agent, You or Both is a judgment call. I told the agent to be conservative. Only the GitHub steps were run with a real browser agent.
- **Rate limit for the demo is in memory** (20 live runs per hour per server instance). A real product needs a shared counter and login.
- **The Composio directory is a snapshot** of `docs.composio.dev/toolkits/managed-auth` taken on 22 Dec 2026 (`data/toolkits.json`).

## What I would build next

1. **Repeat the real setup on a provider with a review.** The GitHub test above had no approval wait. Slack or Google would give a first-hand review time.
2. **Build the 100 from Composio's catalog, not from a list of famous apps.** The catalog has 1,089 OAuth toolkits; 930 have no managed app. The managed 159 need one generated verdict each. The other 930 need the full guide, starting with the most-used. A run costs about 2 minutes and needs no human until the review sample.
3. **Store claims as rows and check the quote.** Each claim keeps its source URL and the sentence that supports it. A nightly job fetches the page and checks the sentence is still there. The health metric is the share of live claims verified inside their freshness window, with a target of 95%.
4. **Flag Composio's two callback URLs.** Composio's docs name the v3 callback. The Gmail, Shopify and Salesforce toolkit pages give the v1 one, and so did the dashboard form and the real request in my GitHub test. A public issue (ComposioHQ/composio#2999, Xero) shows a developer who registered the displayed URI and still got `Invalid redirect_uri`. The guide prints the toolkit page's value and names both. The docs should name one.
5. **Collect real approval times** from developers who used a guide. No provider doc has that number.
6. **Per-tool scopes.** Composio can recommend scopes per tool. A guide should map "this tool needs scope X, the managed app covers Y".

## Files

```
app/                 pages and API routes
components/          guide card, badges, live-run log, copy bar, Lens.tsx (views, proof filter, ticks), Library.tsx (compare by)
scripts/slop-check.mjs  writing check (stop-slop rules), part of npm run check
lib/schema.ts        the guide format
lib/composio.ts      reads Composio's toolkit page: auth schemes, managed app, redirect URI
lib/agent-mistral.ts the live agent loop (Mistral, tested)
lib/agent.ts         shared prompt and evidence audit; Claude version of the loop (not run)
lib/probe.ts         the safe HTTP probe
lib/validate.ts      zod validation, used as the submit_guide tool schema
lib/markdown.ts      Markdown export
data/guides/         8 seed guides
data/verification/   results of the independent check
data/live-examples/  9 guides the live agent made during testing
data/toolkits.json   Composio OAuth toolkit directory snapshot
research/            the briefs given to the research and checking agents
scripts/             structural check for seed guides
```

No credentials are in this repository.
