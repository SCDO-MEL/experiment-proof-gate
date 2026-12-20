# Experiment Proof Gate — Atlassian Marketplace Listing Copy

> DRAFT, local only. Not submitted to the Marketplace. Items marked [TBD] need owner action (partner account, hosted policy URLs, support contact).

## App Name

**Experiment Proof Gate**

## Tagline (short summary)

Verify AI experiment claims against independent reproduction receipts before release — deterministic proof checks in Jira, Confluence, Rovo, and MCP.

## Highlights

### 1. Deterministic proof checks, not opinions
**Title:** Deterministic proof checks, not opinions
**Description:** Every claim is checked against an independent reproduction receipt on five rules: diff SHA-256 match, metrics SHA-256 match, exact step count, primary metric within tolerance (eps), and worker independence. The result is VERIFIED, MISMATCH with itemized reasons, or NEEDS_REPRO, plus a recomputable audit SHA-256.

### 2. Evidence attached to the release decision
**Title:** Evidence attached to the release decision
**Description:** The Jira issue panel shows the verdict and a side-by-side claimed-vs-reproduced table. One click posts a structured verdict comment to the issue, and another publishes a Confluence audit page with a status lozenge, the proof table, blocking reasons, and the audit hash.

### 3. One gate for people, Rovo, and external agents
**Title:** One gate for people, Rovo, and external agents
**Description:** The same verifier powers the Jira panel, the Experiment Proof Gate Rovo agent, and the Experiment Proof Gate MCP tools (verify-experiment, list-unverified-claims, get-experiment-receipt, publish-audit-report). An open skill.md helps third-party agents use the gate correctly. The app runs entirely on Forge with zero external egress.

## Full Description

AI coding and research agents can generate many changes and benchmark claims every day, and those claims are often self-reported. A diff may differ from what was actually run, a metric may drift on re-run, or a result may have been checked only by the worker that produced it.

**Experiment Proof Gate** is a release gate for software and ML teams. It compares an experiment claim with an independent reproduction receipt and gives a clear, reproducible verdict.

**How verification works**

- **diff_sha256** — the claimed code diff hash must equal the reproduced hash.
- **metrics_sha256** — the claimed metrics hash must equal the reproduced hash.
- **Fixed steps** — claimed and reproduced step counts must match exactly.
- **Metric tolerance** — the absolute difference between the claimed and reproduced primary metric must be within eps (default 0.002).
- **Worker independence** — the verifier worker must be different from the trainer worker.

**Verdicts**

- **VERIFIED** — all checks passed.
- **MISMATCH** — a receipt exists but at least one check failed; each failure is listed with exact values.
- **NEEDS_REPRO** — no independent reproduction receipt is on file.

Each verdict includes a deterministic **audit SHA-256** computed from the canonical result.

**Where you use it**

- **Jira issue panel:** verdict lozenge, summary, failure reasons, audit hash, and proof table. Buttons: Run Verification, Post Verdict Comment to Jira, Publish Confluence Audit Report, and Seed Demo Receipts (loads four sanitized demo scenarios so you can try every verdict).
- **Confluence:** audit report pages titled "[Proof Gate VERDICT] ID: title", with a colored status, the linked Jira issue, the proof comparison, blocking reasons, and execution provenance.
- **Rovo agent "Experiment Proof Gate":** ask in chat to verify an experiment, list unverified or mismatched claims blocking release, inspect a receipt, or publish an audit report.
- **Atlassian MCP "Experiment Proof Gate MCP":** the same four actions as MCP tools for external agents, with a skill.md describing the workflow and guardrails.

**Security and privacy**

Built on Atlassian Forge. No external permissions or remote endpoints are declared; data stays in Forge Key-Value Storage, Jira, and Confluence. Scopes: storage:app, read:jira-work, write:jira-work, read:space:confluence, write:page:confluence. Stored app data is removed when the app is uninstalled.

## Categories

- Suggested primary: **Developer Tools** (software release / code quality workflows)
- Suggested secondary: **Productivity**
- [TBD] Confirm the exact category names available in the Marketplace listing form.

## Pricing

**Free**

## Privacy, Terms & Support

- **Privacy Policy:** `PRIVACY.md` in the app repository. Summary: runs 100% on Forge, zero external HTTP requests, stores only claims, receipts, issue links, and audit records in Forge KVS scoped to the customer site, removed on uninstall. Hosted URL: [TBD].
- **Terms of Use:** `TERMS.md` in the app repository. Summary: provided under the MIT License "as is", without warranty; teams remain responsible for final release decisions; users must follow Atlassian acceptable use and developer terms. Hosted URL: [TBD].
- **Support contact / email:** zy2zy2009@gmail.com
- **Vendor:** [TBD — Marketplace partner profile]
- **App icon:** `submission/assets/app-icon-144.png` (144×144), `submission/assets/app-icon-512.png` (512×512), source `submission/assets/app-icon.svg`.
- **Screenshots to capture after deploy:** [TBD] panel VERIFIED (EXP-2026-001), panel MISMATCH (EXP-2026-002), Jira verdict comment, Confluence audit page, Rovo Chat triage.

## Reviewer Testing Notes

1. Install the app on a site with Jira, Confluence, and Rovo enabled, and approve the five scopes listed above.
2. Open any Jira issue and open the **Experiment Proof Gate** panel. Demo data is seeded automatically on first load; otherwise click **Seed Demo Receipts**.
3. Select **EXP-2026-001** → **Run Verification** → expect **VERIFIED** (val_bpb 1.142 vs 1.1428, Δ 0.0008 ≤ 0.002, all rows PASS).
4. Select **EXP-2026-002** → expect **MISMATCH** with reason "val_bpb drift exceeds tolerance: |1.118 - 1.1295| = 0.0115 > eps (0.002)".
5. Select **EXP-2026-003** → expect **MISMATCH** with a diff_sha256 failure (metric delta 0.0004 is within tolerance).
6. Select **EXP-2026-004** → expect **NEEDS_REPRO** (no receipt).
7. Go back to **EXP-2026-001** → **Post Verdict Comment to Jira** → check the comment on the issue.
8. Optionally enter a Confluence space key → **Publish Confluence Audit Report** → open the created page.
9. In Rovo Chat, select **Experiment Proof Gate** and run "List all unverified or mismatched experiment claims blocking release".
10. Optional: connect an MCP client to the Atlassian MCP server and call the **Experiment Proof Gate MCP** tool `verify-experiment` with `{ "experimentId": "EXP-2026-001" }`.

No external accounts, API keys, or configuration are required. The app makes no external network calls.
