# Atlassian Marketplace Listing Checklist (Best Marketplace Published Bonus)

To qualify for the **Best Marketplace Published App ($1,500)** bonus in Codegeist 2026, the app must either be published on the Atlassian Marketplace or **submitted for listing** (with the Marketplace review ticket link provided on Devpost) before **Dec 23, 2026 07:00 AEDT**.

## Prerequisites (Owner Action Required)

1. **Forge App Registration & Production Deploy**
   - Run `forge register` (replaces placeholder `app.id` in `manifest.yml`).
   - Run `forge deploy -e production`.
   - Enable sharing in Atlassian Developer Console → *Distribution* → *Edit* → *Sharing* (generates the judge installation link required by Codegeist rules).
2. **Atlassian Marketplace Partner Account**
   - Sign in at https://marketplace.atlassian.com/manage/vendors/create (free partner account for Ying Zhang or 9Y9 PTY LTD).
   - Complete vendor profile (support email, privacy policy URL, terms URL — `PRIVACY.md` and `TERMS.md` are ready in this repo).
3. **Create App Listing**
   - In Developer Console → *Distribution* → *Atlassian Marketplace*, select **Submit to Marketplace** (Free app listing is fastest for review).
   - Prepare assets:
     - App logo (144x144 PNG)
     - 3–4 screenshots (Jira Issue Panel VERIFIED, MISMATCH, Jira ADF comment, Confluence Audit Report, Rovo Chat)
     - Privacy Policy URL & Terms of Use URL (link to public GitHub `PRIVACY.md` and `TERMS.md`)
   - Note: Zero external egress (`permissions.external` absent) streamlines Marketplace security & privacy checks.
4. **Capture Review Ticket Link**
   - Once submitted, copy the **AMKT / Marketplace review ticket URL** and include it in the Devpost submission form under the *Best Marketplace published app* bonus field.
