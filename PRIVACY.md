# Privacy Policy — Experiment Proof Gate

**Last updated:** December 20, 2026

## Data Residency & Zero External Egress

Experiment Proof Gate runs **100% on Atlassian Forge**. It makes **zero external HTTP requests** and never transmits Jira issues, Confluence pages, experiment claims, or receipts to any third-party server.

## Data Stored

The app stores only experiment claims, reproduction receipts, issue-to-experiment links, and deterministic audit records inside **Atlassian Forge Key-Value Storage (`@forge/kvs`)**, scoped strictly to the customer's Atlassian site.

## Permissions Used

- `storage:app` — Persist claims, receipts, and audit verdicts in Forge KVS.
- `read:jira-work` / `write:jira-work` — Display the issue panel and post structured verification verdict comments when triggered by a user or agent.
- `read:space:confluence` / `write:page:confluence` — Resolve the target Confluence space and publish formatted audit report pages when explicitly requested.

## Data Retention & Deletion

All stored records live in Atlassian-managed Forge KVS and are automatically removed when the app is uninstalled from the Atlassian site.

## Contact

Customer support contact: zy2zy2009@gmail.com
