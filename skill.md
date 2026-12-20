# Experiment Proof Gate — Atlassian MCP Skill

Use this skill to connect external AI coding and research agents (Claude Desktop, Cursor, custom MCP clients) to **Experiment Proof Gate** via the Atlassian Rovo MCP server (`rovo:mcp`).

## Purpose

Prevent unverified or non-reproducible AI/ML benchmark claims from being merged or shipped. Before approving a pull request, closing a Jira release ticket, or publishing a model checkpoint, invoke Experiment Proof Gate's deterministic verifier over MCP.

## Exposed MCP Tools

| Tool Key | Verb | What It Does |
| --- | --- | --- |
| `verify-experiment` | `TRIGGER` | Verifies an experiment claim against its independent reproduction receipt (`diff_sha256`, `metrics_sha256`, fixed steps, `|claimed - reproduced| <= eps`, and worker independence) and optionally posts an ADF verdict comment to Jira. |
| `list-unverified-claims` | `GET` | Lists all `NEEDS_REPRO` and `MISMATCH` experiments currently blocking release (or all claims when `includeVerified: true`). |
| `get-experiment-receipt` | `GET` | Returns the full claim payload, independent reproduction receipt, and latest `audit_sha256` record for a given `experimentId`. |
| `publish-audit-report` | `CREATE` | Generates and publishes a Confluence Storage Format audit page containing the proof table, failure reasons, and deterministic `audit_sha256`. |

## Standard Release-Gate Workflow

1. **Triage open blockers**: Call `list-unverified-claims` with `{ "includeVerified": false }`.
2. **Inspect failures**: For any `MISMATCH` item, call `get-experiment-receipt` with `{ "experimentId": "EXP-2026-002" }` and inspect `failure_reasons`.
3. **Verify & record in Jira**: Call `verify-experiment` with:
   ```json
   {
     "experimentId": "EXP-2026-001",
     "issueKey": "PROJ-12",
     "postComment": true
   }
   ```
4. **Publish audit artifact**: Call `publish-audit-report` with:
   ```json
   {
     "experimentId": "EXP-2026-001",
     "spaceKey": "ENG",
     "issueKey": "PROJ-12"
   }
   ```

## Guardrails for External Agents

- Never mark an experiment `VERIFIED` unless `verify-experiment` returns `verdict: "VERIFIED"`.
- Always quote the exact `audit_sha256`, metric delta, and `eps` tolerance in PR reviews or release sign-offs.
- Treat `NEEDS_REPRO` as a hard release blocker until an independent verifier worker (`verifier_worker_id !== trainer_worker_id`) submits a matching receipt.
