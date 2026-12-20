# Experiment Proof Gate

**Atlassian Codegeist 2026 — Apps for Software Teams**  
Also targeting **Best Agents (Rovo/Assignable)**, **Best App with Atlassian MCP**, and **Best Marketplace Published App**.

## Problem

AI coding and research agents can generate dozens of model tweaks, Triton kernels, and hyperparameter patches per day—but self-reported benchmark numbers are brittle. Teams lose days debugging regressions caused by unverified diffs, silent metric drift, or self-verified runs.

## Solution

**Experiment Proof Gate** is a 100% Atlassian Forge-native release gate (zero external egress) that turns independent reproduction receipts into deterministic Jira & Confluence decisions:

1. **Deterministic Proof Verifier (`src/verifier.js`)**: Checks `diff_sha256`, `metrics_sha256`, fixed step counts, primary metric tolerance (`|claimed - reproduced| <= eps`, default `0.002`), and worker independence (`verifier_worker_id !== trainer_worker_id`). Emits `VERIFIED`, `MISMATCH` (itemized reasons), or `NEEDS_REPRO`, plus a deterministic `audit_sha256`.
2. **Jira Issue Panel (`jira:issuePanel`, UI Kit 2 `@forge/react`)**: Interactive verdict badge, side-by-side comparison table, demo scenario selector (`EXP-2026-001`..`004`), one-click Jira ADF comment posting, and Confluence audit page publishing.
3. **Rovo Agent (`rovo:agent` + `action`)**: Conversational release-gate auditor in Rovo Chat that invokes `verify-experiment`, `list-unverified-claims`, `get-experiment-receipt`, and `publish-audit-report`.
4. **Atlassian MCP Server (`rovo:mcp`) + `skill.md`**: Exposes the same 4 verification tools over Atlassian's Rovo MCP server so external agents (Claude, Cursor, CI bots) can enforce the proof gate directly.

## Architecture

```
Jira Issue Panel (@forge/react) ──┐
Rovo Chat Agent (rovo:agent)   ───┼──▶ Forge Functions (Node 22)
External MCP Client (rovo:mcp) ───┘      ├── Deterministic Verifier (crypto SHA-256)
                                         ├── Forge KVS (@forge/kvs)
                                         ├── Jira REST API v3 (ADF Comments)
                                         └── Confluence REST API v2 (Audit Pages)
```

Zero external network egress: all data stays inside Atlassian Forge KVS, Jira, and Confluence.

## Sanitized Demo Scenarios Included

| Experiment ID | Verdict | What It Demonstrates |
| --- | --- | --- |
| `EXP-2026-001` | `VERIFIED` | FlashAttention-3 Triton kernel + Muon optimizer (`val_bpb` 1.1420 vs 1.1428, Δ=0.0008 <= 0.002, hashes & steps match, independent worker). |
| `EXP-2026-002` | `MISMATCH` | FP8 KV-cache quantization — metric drift (`val_bpb` 1.1180 vs 1.1295, Δ=0.0115 > 0.002). |
| `EXP-2026-003` | `MISMATCH` | Speculative decoding draft head — `diff_sha256` mismatch between claim and verifier receipt. |
| `EXP-2026-004` | `NEEDS_REPRO` | Sparse MoE router load-balancing — missing independent reproduction receipt. |

## Local Development & Verification

```bash
npm install
npm test
forge lint
```

## Deployment & Judge Testing Instructions

1. Authenticate with Atlassian Forge CLI (`forge login`) and provision a Rovo-enabled dev site (`forge site provision`).
2. Register the app (`forge register`), deploy (`forge deploy`), and install (`forge install --demo-site`) on Jira (and Confluence for audit page creation).
3. Open any Jira issue and click **Experiment Proof Gate** in the issue panel.
4. Click **Seed Demo Receipts** (auto-seeded on first load), switch between `EXP-2026-001` (`VERIFIED`), `EXP-2026-002` (`MISMATCH`), `EXP-2026-003` (`MISMATCH`), and `EXP-2026-004` (`NEEDS_REPRO`).
5. Click **Run Verification**, **Post Verdict Comment to Jira**, and **Publish Confluence Audit Report**.
6. Open **Rovo Chat**, select **Experiment Proof Gate**, and run any conversation starter (e.g., *"List all unverified or mismatched experiment claims blocking release"*).
