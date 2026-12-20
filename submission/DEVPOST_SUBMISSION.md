# Experiment Proof Gate — Devpost Submission (Atlassian Codegeist 2026)

> Status: Forge app registered and deployed to `development` and `production` (App ID `ari:cloud:ecosystem::app/d0409bae-d6fe-4bc1-83fc-9d2708c496f4`). Distribution Sharing is enabled and the Judge Installation Link is listed below. Public GitHub repo is live. The public demo video is live at https://youtu.be/_4AoubVY0vA (3:32). The Devpost submission form has **not** been submitted yet.
> Entrant: Ying Zhang (individual), Australia. Track: **Apps for Software Teams**.
> Bonus prizes targeted: Best Agents (Rovo/Assignable), Best app with Atlassian MCP, Best Marketplace published app.
> Rules note: one submission can win at most **one Grand Prize + one Bonus Prize**.
> Every module key, action key, scope, and number below was checked against `manifest.yml` and `src/` on 2026-12-20. `npm test`: 12/12 passing.

---

## Project Title

**Experiment Proof Gate**

## Tagline

Turn AI experiment claims into proof-backed release decisions in Jira, Confluence, and Rovo — deterministic SHA-256 and tolerance checks, zero external egress.

---

## Inspiration

AI coding and research agents can now produce dozens of model tweaks, kernel patches, and hyperparameter changes every day. Each one usually comes with a self-reported benchmark number. Those numbers are brittle: a diff may not be the diff that was actually run, a metric can drift when someone else re-runs it, or the same worker that trained the model may also have "verified" it.

When an unverified claim slips into a pull request or a release ticket, software teams lose days chasing regressions, and nobody can later show *why* a change was accepted. We wanted the proof to live where release decisions already happen: the Jira issue, the Confluence release page, and the team's Rovo agent.

## What it does

**Experiment Proof Gate** is a release gate built on Atlassian Forge. It checks an experiment **claim** against an **independent reproduction receipt** and returns one of three verdicts:

- **VERIFIED** — every check passed.
- **MISMATCH** — a receipt exists, but at least one check failed. Each failure is listed with the exact values.
- **NEEDS_REPRO** — no independent reproduction receipt is on file yet.

The verifier (`src/verifier.js`) runs five deterministic checks:

1. `diff_sha256` — the claimed code diff hash equals the hash the verifier reproduced.
2. `metrics_sha256` — the claimed metrics hash equals the reproduced metrics hash.
3. **Fixed steps** — the claimed and reproduced step counts match exactly.
4. **Metric tolerance** — `|claimed − reproduced| ≤ eps` on the primary metric (default metric `val_bpb`, default `eps = 0.002`; a claim can set its own `eps`).
5. **Worker independence** — `verifier_worker_id` must differ from `trainer_worker_id`.

Every result also gets a deterministic **`audit_sha256`**: the SHA-256 of the canonical JSON (sorted keys) of the verdict and its checks. The same inputs always produce the same audit hash, so anyone can recompute it.

The same verifier is reached from four surfaces:

- **Jira Issue Panel** (`jira:issuePanel`, key `experiment-proof-panel`, UI Kit 2): a verdict lozenge, a plain-language summary, the itemized failure reasons, the audit SHA-256, and a side-by-side *Claimed (Trainer)* vs *Reproduced (Verifier)* table with PASS / FAIL / PENDING lozenges. Buttons: **Run Verification**, **Post Verdict Comment to Jira** (a structured ADF comment), **Publish Confluence Audit Report**, and **Seed Demo Receipts**. A dropdown binds one of the four sanitized demo scenarios (`EXP-2026-001`…`004`) to the current issue.
- **Rovo Agent** (`rovo:agent`, key `proof-gate-agent`, named "Experiment Proof Gate"): a release-gate auditor in Rovo Chat with four conversation starters. It is instructed to inspect every check, never fabricate hashes or metrics, and cite exact values, deltas, `audit_sha256`, and failure reasons.
- **Atlassian MCP** (`rovo:mcp`, key `proof-gate-mcp`, named "Experiment Proof Gate MCP"): exposes the same actions as MCP tools to external agents, with an open `skill.md` that describes the release-gate workflow and guardrails.
- **Confluence audit pages**: a Storage Format page titled `[Proof Gate <VERDICT>] <ID>: <title>`, with a colored status macro (Green / Red / Yellow), the linked Jira issue, the proof comparison table, blocking reasons, the audit SHA-256, and execution provenance (trainer GPU, verifier GPU, receipt ID).

Shared **actions** (used by both the Rovo agent and the MCP server):

| Action key | Verb | Purpose |
| --- | --- | --- |
| `verify-experiment` | TRIGGER | Verify a claim against its receipt; optionally bind to and post the verdict comment on a Jira issue (`issueKey`, `postComment`). |
| `list-unverified-claims` | GET | List claims that are `NEEDS_REPRO`, `MISMATCH`, or not yet verified (`includeVerified: true` returns all). |
| `get-experiment-receipt` | GET | Return the full claim, receipt, and latest audit record for an experiment. |
| `publish-audit-report` | CREATE | Re-run verification and publish the Confluence audit page (optional `spaceKey`, `issueKey`). |

**Built-in sanitized demo scenarios** (from `src/demoData.js`; verdicts confirmed by running the verifier):

| Experiment | Scenario | Verdict | Key numbers |
| --- | --- | --- | --- |
| `EXP-2026-001` | FlashAttention-3 Triton kernel + Muon optimizer | **VERIFIED** | `val_bpb` 1.142 claimed vs 1.1428 reproduced, Δ = 0.0008 ≤ 0.002; hashes, steps, and independence all pass |
| `EXP-2026-002` | FP8 KV-cache quantization | **MISMATCH** (metric drift) | 1.118 vs 1.1295, Δ = 0.0115 > 0.002 |
| `EXP-2026-003` | Speculative decoding draft head | **MISMATCH** (diff hash) | Δ = 0.0004 is within tolerance, but `diff_sha256` differs (claimed `e1d2c3b4a596…` vs reproduced `9999c3b4a596…`) |
| `EXP-2026-004` | Sparse MoE router load-balancing | **NEEDS_REPRO** | Claim submitted; no receipt yet |

## How we built it

- **Atlassian Forge**, runtime `nodejs22.x`.
- **UI Kit 2** with `@forge/react` (Lozenge, SectionMessage, DynamicTable, Select, Badge, ButtonGroup) and `@forge/resolver` for the panel resolvers (`getPanelState`, `seedDemoData`, `selectExperiment`, `runVerification`, `postVerdictComment`, `publishConfluenceReport`).
- **Deterministic verifier** in plain Node.js using the built-in `crypto` module for SHA-256 and a canonical JSON serializer, so audit hashes do not depend on key order.
- **Forge Key-Value Storage (`@forge/kvs`)** for claims, receipts, audit records, and issue-to-experiment bindings (keys prefixed `epg:`). Demo data is seeded automatically when storage is empty, and **Seed Demo Receipts** re-seeds it.
- **Jira REST API v3** — verdict comments are posted as Atlassian Document Format (heading, summary, comparison table, failure list, audit hash) with `api.asUser()`.
- **Confluence REST API v2** — `/wiki/api/v2/spaces` resolves the space (by key, or the first accessible space) and `/wiki/api/v2/pages` creates the Storage Format audit page, also as the current user.
- **Rovo**: `rovo:agent` + four `action` modules + `rovo:mcp`.
- **Zero external egress**: the manifest declares no external permissions and no remote endpoints. Data stays in Forge KVS, Jira, and Confluence.
- **Least-privilege scopes**: `storage:app`, `read:jira-work`, `write:jira-work`, `read:space:confluence`, `write:page:confluence`.
- **Tests**: Node's built-in test runner with an in-memory KVS adapter and injected Atlassian clients. 12/12 tests pass, covering all four demo verdicts, the combined independence/steps/metrics-hash failure case, ADF and Confluence output shape, idempotent seeding, and each action handler.

## Challenges we ran into

- **Making the verdict reproducible, not just plausible.** An LLM can summarize a claim, but a release gate needs an answer anyone can recompute. We kept the verdict entirely deterministic and used the agent only to orchestrate, explain, and record it.
- **One source of truth across three entry points.** The panel, the Rovo agent, and MCP clients all need identical results. We routed all of them through the same `verifyExperiment` function and the same action handlers.
- **Stable audit hashes.** JSON key order can change a hash, so we canonicalize objects with sorted keys before hashing.
- **Catching "right number, wrong code".** `EXP-2026-003` shows a metric that reproduces within tolerance while the diff hash does not match. Hash checks and tolerance checks are therefore separate, and both must pass.
- **Fitting the manifest schema.** We validated the manifest against the Forge CLI 16.2.0 schema (YAML, modules, permissions, resources) with 0 errors and 0 warnings.

## Accomplishments that we're proud of

- A single deterministic verifier that produces the same verdict and `audit_sha256` from the Jira panel, Rovo Chat, and MCP.
- Three clearly separated outcomes, including **NEEDS_REPRO**, so "not yet proven" is never confused with "failed" or "passed".
- Evidence written back into the team's workflow: structured Jira ADF comments and Confluence audit pages that cite exact hashes, deltas, and tolerance.
- A fully Forge-native design with zero external egress and five minimal scopes.
- 12/12 offline unit tests passing.

## What we learned

- Agent workflows are more trustworthy when the agent explains a deterministic result instead of deciding it.
- Independence matters as much as accuracy: a receipt from the same worker that trained the model is not independent proof.
- Jira comments and Confluence pages are good audit artifacts because they stay attached to the decision they justify.

## What's next

- Ingest real claims and receipts automatically from CI pipelines and experiment trackers through the MCP tools.
- Add Jira workflow conditions or validators so an issue cannot move to "Done" while its bound experiment is `MISMATCH` or `NEEDS_REPRO`.
- Add a Confluence macro or dashboard that summarizes proof-gate status across a release.
- Let teams configure default tolerance, metric direction, and required checks per project.

---

## Judging criteria

### Technological Implementation
A non-trivial Forge app with a Jira issue panel, a Rovo agent, four reusable actions, and an MCP server, all backed by one deterministic verifier (SHA-256 hash comparison, exact step matching, epsilon tolerance, worker independence, canonical audit hash). It writes real Jira ADF comments through REST v3 and creates Confluence pages through REST v2, persists state in Forge KVS, runs as the current user, declares five minimal scopes and no external egress, and is covered by 12 passing unit tests. Four demo scenarios exercise every verdict and two different failure modes, so it is not a single hardcoded path.

### Design
The panel is built for a quick release decision: the verdict lozenge and summary come first, then itemized reasons, then the full claimed-vs-reproduced table with PASS / FAIL / PENDING lozenges, then the audit hash. The three verdicts use consistent colors across the panel (success / error / warning) and Confluence (green / red / yellow status macros). Actions are one click in Jira, plain language in Rovo Chat (four conversation starters), and structured tool calls for external agents.

### Potential Impact
The audience is software and ML teams that accept AI-generated changes with self-reported benchmark results. The app addresses the problem directly: before a change is merged or a release ticket is closed, the claim must be backed by an independent reproduction receipt that matches on code hash, metrics hash, steps, and metric within tolerance. Failed or missing proof stays visible as itemized Jira comments and Confluence reports, which cuts time lost to regressions caused by unverified claims and leaves an auditable trail.

### Innovation / Idea
Instead of asking an AI to judge another AI's claim, the app treats reproduction receipts as evidence and applies cryptographic and numeric checks. It adds worker independence as a first-class check, separates "not reproduced yet" from "failed", and gives every verdict a recomputable audit hash. The same proof gate is available to humans in Jira, to Rovo in chat, and to external agents over MCP.

### Presentation
The demo video (3:32, https://youtu.be/_4AoubVY0vA) follows one story: the problem, a VERIFIED claim recorded in Jira, two different MISMATCH failures, triage in Rovo Chat with a Confluence audit page, the same tools called over MCP, and the zero-egress architecture. See the Judge Testing Guide below to reproduce every step.

---

## Bonus prize write-ups

### Best Agents — Rovo / Assignable agents
Experiment Proof Gate includes a `rovo:agent` (`proof-gate-agent`) backed by four reusable `action` modules: `verify-experiment`, `list-unverified-claims`, `get-experiment-receipt`, and `publish-audit-report`. The agent acts as a release-gate auditor: it triages open blockers, explains exactly which check failed with the real values, posts the verdict to Jira when asked, and publishes a Confluence audit page. Its prompt requires it to inspect every deterministic check, never fabricate hashes or metrics, and cite `audit_sha256`. Because the actions are separate modules, other agents can reuse them as tools.

### Best app with Atlassian MCP
The `rovo:mcp` module (`proof-gate-mcp`, "Experiment Proof Gate MCP") exposes the same four actions as MCP tools, so external coding or research agents can enforce the proof gate before approving a pull request or closing a release ticket. The repository ships an open `skill.md` that third-party agents can load. It documents each tool, its verb and inputs, a four-step release-gate workflow (triage → inspect → verify and record in Jira → publish the audit page), and guardrails such as "never mark an experiment VERIFIED unless `verify-experiment` returns `verdict: "VERIFIED"`".

### Best Marketplace published app
Experiment Proof Gate is prepared for a free Atlassian Marketplace listing: app icon (144×144 and 512×512 PNG), listing copy with three highlights, a privacy policy stating zero external egress and Forge KVS-only storage, terms of use, and reviewer testing notes. Listing or review status: **[TBD — Marketplace listing URL or review ticket URL]**.

---

## Judge Testing Guide

**Prerequisites:** a Jira site with Confluence and Rovo enabled, where the app is installed from the install link.

1. Install the app from the distribution link below. Approve the requested scopes (`storage:app`, `read:jira-work`, `write:jira-work`, `read:space:confluence`, `write:page:confluence`).
2. Open any Jira issue and open the **Experiment Proof Gate** issue panel. The four demo scenarios are seeded automatically on first load. If needed, click **Seed Demo Receipts**.
3. **`EXP-2026-001` (VERIFIED):** choose it in *Demo Scenario Bound to This Issue* and click **Run Verification**. Expect a green **VERIFIED** lozenge, `val_bpb` 1.142 vs 1.1428 (Δ = 0.0008, eps = 0.002), and PASS on all five rows. Click **Post Verdict Comment to Jira** and check the ADF comment with the comparison table and audit SHA-256.
4. **`EXP-2026-002` (MISMATCH, metric drift):** expect a red **MISMATCH** and the reason `val_bpb drift exceeds tolerance: |1.118 - 1.1295| = 0.0115 > eps (0.002)`.
5. **`EXP-2026-003` (MISMATCH, diff hash):** expect **MISMATCH** with `diff_sha256` FAIL, even though the metric delta (0.0004) is within tolerance.
6. **`EXP-2026-004` (NEEDS_REPRO):** expect the pending verdict, "Awaiting receipt" in the reproduced column, and PENDING lozenges.
7. **Confluence:** optionally enter a space key, then click **Publish Confluence Audit Report**. Open the new page `[Proof Gate <VERDICT>] <ID>: …` and check the status macro, proof table, blocking reasons, and audit SHA-256.
8. **Rovo Chat:** open Rovo, select the **Experiment Proof Gate** agent, and try the conversation starters:
   - "Verify experiment EXP-2026-001 and summarize the proof verdict"
   - "List all unverified or mismatched experiment claims blocking release"
   - "Inspect the receipt for EXP-2026-002 and explain why it failed"
   - "Publish a Confluence audit report for EXP-2026-001"
9. **Atlassian MCP:** connect an MCP client to the site's Atlassian MCP server, list the **Experiment Proof Gate MCP** tools, and call `list-unverified-claims` (`{ "includeVerified": false }`), then `verify-experiment` (`{ "experimentId": "EXP-2026-001" }`). Optionally load `skill.md` into the client.

## Links & IDs

| Item | Value |
| --- | --- |
| Developer Console App ID | `ari:cloud:ecosystem::app/d0409bae-d6fe-4bc1-83fc-9d2708c496f4` |
| Distribution Console URL | https://developer.atlassian.com/console/myapps/d0409bae-d6fe-4bc1-83fc-9d2708c496f4/manage/distribution |
| Official Judge Installation Link | https://developer.atlassian.com/console/install/d0409bae-d6fe-4bc1-83fc-9d2708c496f4?signature=AYABeKRDdkqPm2o5NWRe5S9KAnwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLhfJG%2Fp5shs5W7UX%2BOOlIAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDFuD9rgjxnjrc%2BNXIAIBEIA7L4pHAMpSuUj6TNNoUK7QYkdygBGaBCUmwbonqX%2BHPzC5%2BZfubKEa%2FJDRZa%2BgwgqpdXRJqkkxpgcQdsgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH%2FjC%2B5ya6AHfUlElJfkoQNAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMx7ayU%2FEHxJ7C5p%2BjAgEQgDue1E5bgvI7brAlTqwS3azsA3lJG005FJo9Ys2EKfhEy9lPBwvKpDKgCHPSs%2FYiXfWghDFTVaEVOEM9LgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAZNHHjGRTBgz8Oz2IhItoGUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzQehxkvS09Yj%2FDGmoCARCAO7R9%2FDjogiu7Sv0mQhaudrIJgjrFWQN88%2BFunva5pg1wTMnX1CdYCSxG084ipevzzaEj81jKm9EhzQpdAgAAAAAMAAAQAAAAAAAAAAAAAAAAAOsptNsRmwbpDbqfE%2BIgzkn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJwt2F97uS9oCYWjEBzLBdIy3HmgXmfQM73y3eXMuMyOhy5cZ79FU0f19oDoZk75qdeknSP0wMf4nG3wdXjM1t9wqk%3D&product=jira&product=confluence |
| Demo video (public, < 5 min) | https://youtu.be/_4AoubVY0vA |
| Devpost preview | https://devpost.com/software/experiment-proof-gate |
| Marketplace listing or review ticket URL | `[TBD]` |
| GitHub Repo | https://github.com/SCDO-MEL/experiment-proof-gate |
| Privacy Policy | https://github.com/SCDO-MEL/experiment-proof-gate/blob/main/PRIVACY.md |
| Terms of Service | https://github.com/SCDO-MEL/experiment-proof-gate/blob/main/TERMS.md |

## Built with

Atlassian Forge · Forge UI Kit 2 (`@forge/react`) · `@forge/resolver` · `@forge/kvs` · Rovo Agent (`rovo:agent`) · Rovo actions (`action`) · Atlassian MCP (`rovo:mcp`) · Jira REST API v3 (ADF) · Confluence REST API v2 · Node.js `crypto` (SHA-256) · Node.js test runner
