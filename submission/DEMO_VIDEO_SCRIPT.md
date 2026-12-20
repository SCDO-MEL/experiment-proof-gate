# Experiment Proof Gate — Demo Video Script (4:15)

> DRAFT storyboard and narration. Total runtime **4:15**, under the 5:00 limit.
> Rules: the video must show the project working, must not include third-party trademarks, and must not use copyrighted music or material.
> The app is deployed to `development` and `production`; live Jira/Confluence/Rovo screenshots can be recorded on an installed site. Every on-screen result below matches the current code and demo data.

## Production notes

- **Audio:** voice-over only, or voice-over with original or royalty-free music that you have permission to use. No copyrighted music.
- **Trademarks:** hide or crop browser bookmarks, OS taskbars, and unrelated logos. Demo data `gpu_name` values use neutral labels only (for example "Accelerator-24G-NodeA (Sandbox Pool A)", a dedicated accelerator node); no third-party hardware brand names appear in the code, the Confluence report's *Execution Provenance* section, or this script. If a live screenshot ever shows a vendor name or logo, crop or blur it before use. Platform names that are part of the product itself (Jira, Confluence, Rovo, Forge) are fine; avoid other vendors' names and logos in narration and on screen.
- **Captions:** burn in or upload English captions.
- **Voice:** calm, about 150 words per minute. Narration totals roughly 600 words, which fits 4:15.

---

## Shot list

| # | Time | Duration | Visual | On-screen text |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:35 | 35 s | Title card with app icon, then a mock release ticket whose comment says "beats baseline, ship it" with no evidence attached | "Experiment Proof Gate — proof-backed release decisions" |
| 2 | 0:35–1:40 | 65 s | Jira issue → open **Experiment Proof Gate** panel → select `EXP-2026-001` → **Run Verification** → VERIFIED table → **Post Verdict Comment to Jira** → scroll to the comment | "EXP-2026-001 · VERIFIED" |
| 3 | 1:40–2:25 | 45 s | Switch to `EXP-2026-002` (metric drift), then `EXP-2026-003` (diff hash mismatch), then a quick flash of `EXP-2026-004` (NEEDS_REPRO) | "MISMATCH: metric drift" / "MISMATCH: diff hash" / "NEEDS_REPRO" |
| 4 | 2:25–3:25 | 60 s | Rovo Chat → **Experiment Proof Gate** agent → starter "List all unverified or mismatched experiment claims blocking release" → "Inspect the receipt for EXP-2026-002…" → "Publish a Confluence audit report for EXP-2026-001" → open the Confluence page | "Rovo agent: proof-gate-agent" |
| 5 | 3:25–3:55 | 30 s | External MCP client connected to the Atlassian MCP server → list tools → call `list-unverified-claims` → call `verify-experiment` for `EXP-2026-001` → split view of `skill.md` | "Atlassian MCP: proof-gate-mcp + skill.md" |
| 6 | 3:55–4:15 | 20 s | Architecture diagram (panel, Rovo agent, MCP → Forge functions → verifier, KVS, Jira, Confluence) → closing card | "100% on Forge · zero external egress · 5 minimal scopes" |

---

## Narration script

### 1. Problem hook — 0:00–0:35

> AI agents can now produce dozens of model tweaks, kernel patches, and benchmark claims every day. Most of those claims come with a single self-reported number.
> But a number is not proof. The code that was run might not be the code that was submitted. A result can drift when someone else re-runs it. And sometimes the same worker that trained the model is the one that "verified" it.
> When an unverified claim slips into a release, teams lose days chasing regressions, and nobody can show why the change was accepted.
> Experiment Proof Gate puts the proof where release decisions already happen: in Jira, in Confluence, and with your Rovo agent.

### 2. Jira Issue Panel — EXP-2026-001 VERIFIED — 0:35–1:40

*(Open a Jira issue and open the Experiment Proof Gate panel.)*

> Here is a Jira issue for a release candidate. I open the Experiment Proof Gate panel.
> The panel is bound to a demo scenario. I'll pick EXP-2026-001, a fused attention kernel combined with an optimizer schedule change, and click Run Verification.

*(VERIFIED lozenge appears; zoom on the table.)*

> The verdict is VERIFIED. The gate ran five deterministic checks.
> First, the claimed diff SHA-256 matches the hash the independent verifier reproduced. Second, the metrics SHA-256 matches. Third, both runs used the same fixed step count, 500.
> Fourth, the primary metric, validation bits per byte: the claim says 1.142, the reproduction measured 1.1428. The difference is 0.0008, within the tolerance of 0.002.
> Fifth, worker independence: the trainer was worker-trainer-alpha, and the verifier was worker-verifier-beta. They are different, so the reproduction is independent.
> Every result also gets an audit SHA-256, computed from the canonical verdict, so anyone can recompute it.

*(Click Post Verdict Comment to Jira; scroll to the comment.)*

> One click posts the verdict to the issue as a structured comment: the verdict, the comparison table, and the audit hash. The decision and its evidence now live together.

### 3. MISMATCH cases and NEEDS_REPRO — 1:40–2:25

*(Switch to EXP-2026-002.)*

> Now EXP-2026-002, an FP8 KV-cache quantization claim. The verdict is MISMATCH.
> The hashes match and the steps match, but the metric does not. The claim says 1.118, the reproduction measured 1.1295. That is a drift of 0.0115, far beyond the 0.002 tolerance. The panel lists the exact reason.

*(Switch to EXP-2026-003.)*

> EXP-2026-003 is more subtle. The metric reproduces within tolerance, with a difference of only 0.0004. But the diff SHA-256 does not match: the code the verifier ran is not the code the claim describes. A matching number is not enough. The gate catches it.

*(Briefly switch to EXP-2026-004.)*

> And EXP-2026-004 has no independent receipt yet, so the verdict is NEEDS_REPRO. Not proven yet is kept separate from failed and from passed.

### 4. Rovo Agent triage and Confluence audit page — 2:25–3:25

*(Open Rovo Chat, select the Experiment Proof Gate agent.)*

> Release managers don't always want to open every issue. In Rovo Chat, I select the Experiment Proof Gate agent and ask it to list all unverified or mismatched experiment claims blocking release.

*(Agent lists EXP-2026-002, 003, 004.)*

> The agent calls the list-unverified-claims action and returns the three blockers, with their verdicts and reasons.

*(Ask: "Inspect the receipt for EXP-2026-002 and explain why it failed".)*

> I ask why EXP-2026-002 failed. The agent inspects the receipt and explains the metric drift with the exact values. Its instructions are strict: check every deterministic rule, never invent hashes or metrics, and cite the audit SHA-256. The verdict itself always comes from the deterministic verifier, not from the language model.

*(Ask: "Publish a Confluence audit report for EXP-2026-001"; open the page.)*

> Finally, I ask it to publish a Confluence audit report for EXP-2026-001. The agent creates a page with a green VERIFIED status, the linked Jira issue, the full proof comparison, and the audit SHA-256. That is a release-readiness record the whole team can review.
> The same report can be published straight from the Jira panel.

### 5. Atlassian MCP — 3:25–3:55

*(Show an MCP client; hide any client branding or logos.)*

> Coding agents make many of these changes in the first place, so they should be able to check the proof too.
> Through the Atlassian MCP server, the proof-gate-mcp module exposes the same four tools: verify-experiment, list-unverified-claims, get-experiment-receipt, and publish-audit-report.
> Here an external agent lists the open blockers, then verifies EXP-2026-001 and receives the same VERIFIED verdict and the same audit hash.
> An open skill file tells third-party agents how to use the gate, including one key rule: never call an experiment verified unless the verifier returns VERIFIED.

### 6. Architecture and close — 3:55–4:15

*(Architecture diagram.)*

> Experiment Proof Gate runs entirely on Atlassian Forge. The Jira panel, the Rovo agent, and MCP clients all share one deterministic verifier. Data stays in Forge storage, Jira, and Confluence, with zero external egress and five minimal permission scopes.

*(Closing card.)*

> Experiment Proof Gate: don't ship the claim, ship the proof.

---

## Timing check

| Segment | Window | Seconds |
| --- | --- | --- |
| Problem hook | 0:00–0:35 | 35 |
| Jira panel VERIFIED | 0:35–1:40 | 65 |
| MISMATCH / NEEDS_REPRO | 1:40–2:25 | 45 |
| Rovo agent + Confluence | 2:25–3:25 | 60 |
| Atlassian MCP | 3:25–3:55 | 30 |
| Architecture & close | 3:55–4:15 | 20 |
| **Total** | | **255 s = 4:15** |
