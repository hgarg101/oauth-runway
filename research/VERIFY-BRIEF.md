# Independent check of one OAuth setup guide

You are a second, sceptical reviewer. Another agent wrote the guide. Your job is to check a sample of its claims against the real sources and fix what is wrong. Assume nothing in the guide is true until you see it on the page yourself.

## Steps
1. Read the guide JSON at the path in your task. Read lib/schema.ts for the format.
2. Pick the 7 claims that would hurt a developer most if wrong. Always include: the main approval-time number, the main cost number, the "who needs review" rule, one token-lifetime or test-mode limit, one redirect or PKCE fact, and two probes (re-run them with curl exactly as recorded; fake values only, no login, no secrets).
3. For each claim: open the cited source URL yourself (web fetch; if blocked, try the Browser pane or a search for the same official page). Find the sentence that supports or contradicts the claim.
4. Give each claim one verdict:
   - "confirmed": the source or the re-run probe says the same thing.
   - "corrected": the source says something different. Fix the guide JSON in place (keep the format, keep style: short plain sentences, no em dashes) and add one line to the guide's `corrections` array that starts with "Independent check:".
   - "unverifiable": you could not open the source or it does not say it. Lower that claim's evidence level in the guide if needed (documented -> community or inferred) and add a specific line to `uncertain`.
5. If you change a headline number in `time`, update `glance` and `verdict` too so they agree (glance values: max 22 characters each).
6. Write your result to the verification path in your task as JSON:
   {"slug": "...", "checkedAt": "2026-12-22", "claims": [{"claim": "one sentence, as the guide states it", "where": "e.g. time.approvalWait or phases[3].steps[1]", "method": "re-read source s9" | "re-ran probe p2", "sourceUrl": "...", "verdict": "confirmed|corrected|unverifiable", "finding": "what you saw, max 40 words; quote under 15 words allowed", "change": "what you changed in the guide, or empty"}], "summary": "2 sentences"}
7. Validate both files parse: node -e "JSON.parse(require('fs').readFileSync('<path>','utf8'));console.log('ok')"

Rules: do not rewrite parts you did not check. Do not add new claims without a source you opened. Do not create accounts or log in anywhere. Reply with a 6-line summary: counts per verdict and the most important correction.
