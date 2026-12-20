'use strict';

const Resolver = require('@forge/resolver').default;
const {
  verifyExperiment,
  buildJiraAdfComment,
  buildConfluenceStorageReport
} = require('../verifier');
const { createStorage } = require('../storage');
const atlassian = require('../atlassian');

const resolver = new Resolver();

function extractIssueKey(context) {
  return (
    context?.extension?.issue?.key ||
    context?.extension?.issueKey ||
    null
  );
}

async function buildPanelPayload(storage, issueKey, requestedExperimentId) {
  const experiments = await storage.listExperiments();
  const binding = issueKey ? await storage.getIssueExperiment(issueKey) : null;

  const selectedId =
    requestedExperimentId ||
    (binding && binding.experimentId) ||
    (experiments[0] && experiments[0].experiment_id) ||
    null;

  const selected = experiments.find((e) => e.experiment_id === selectedId) || experiments[0] || null;
  const verification = selected
    ? selected.audit || verifyExperiment(selected.claim, selected.receipt)
    : null;

  return {
    issueKey,
    selectedExperimentId: selected ? selected.experiment_id : null,
    experiments: experiments.map((e) => {
      const v = e.audit || verifyExperiment(e.claim, e.receipt);
      return {
        experiment_id: e.experiment_id,
        title: e.claim.title || e.experiment_id,
        track: e.claim.track || 'autoresearch',
        verdict: v.verdict
      };
    }),
    claim: selected ? selected.claim : null,
    receipt: selected ? selected.receipt : null,
    verification
  };
}

resolver.define('getPanelState', async ({ payload, context }) => {
  const storage = createStorage();
  const issueKey = extractIssueKey(context);
  return buildPanelPayload(storage, issueKey, payload?.experimentId);
});

resolver.define('seedDemoData', async ({ context }) => {
  const storage = createStorage();
  const issueKey = extractIssueKey(context);
  const seedResult = await storage.seedDemoData({ force: true });
  const state = await buildPanelPayload(storage, issueKey, null);
  return {
    ...state,
    notice: `Seeded ${seedResult.seededCount} sanitized demo experiments into Forge KVS.`
  };
});

resolver.define('selectExperiment', async ({ payload, context }) => {
  const storage = createStorage();
  const issueKey = extractIssueKey(context);
  const experimentId = String(payload?.experimentId || '').trim();
  if (issueKey && experimentId) {
    await storage.bindIssueToExperiment(issueKey, experimentId);
  }
  const state = await buildPanelPayload(storage, issueKey, experimentId);
  return {
    ...state,
    notice: `Bound ${issueKey || 'panel'} to ${experimentId}.`
  };
});

resolver.define('runVerification', async ({ payload, context }) => {
  const storage = createStorage();
  const issueKey = extractIssueKey(context);
  const experimentId = String(payload?.experimentId || '').trim();
  const claim = await storage.getClaim(experimentId);
  if (!claim) {
    throw new Error(`Experiment "${experimentId}" not found in Forge KVS.`);
  }
  const receipt = await storage.getReceipt(experimentId);
  const verification = verifyExperiment(claim, receipt);
  await storage.saveAudit(experimentId, verification);
  if (issueKey) {
    await storage.bindIssueToExperiment(issueKey, experimentId);
  }
  const state = await buildPanelPayload(storage, issueKey, experimentId);
  return {
    ...state,
    notice: `Verification complete: ${verification.verdict} (audit ${verification.audit_sha256.slice(0, 12)}...).`
  };
});

resolver.define('postVerdictComment', async ({ payload, context }) => {
  const storage = createStorage();
  const issueKey = extractIssueKey(context);
  if (!issueKey) {
    throw new Error('Could not resolve current Jira issue key from context.');
  }
  const experimentId = String(payload?.experimentId || '').trim();
  const claim = await storage.getClaim(experimentId);
  if (!claim) {
    throw new Error(`Experiment "${experimentId}" not found.`);
  }
  const receipt = await storage.getReceipt(experimentId);
  const verification = verifyExperiment(claim, receipt);
  await storage.saveAudit(experimentId, verification);

  const adf = buildJiraAdfComment(verification, claim);
  const comment = await atlassian.postJiraComment(issueKey, adf);
  const state = await buildPanelPayload(storage, issueKey, experimentId);
  return {
    ...state,
    notice: `Posted ${verification.verdict} verdict comment (#${comment.id}) to ${issueKey}.`
  };
});

resolver.define('publishConfluenceReport', async ({ payload, context }) => {
  const storage = createStorage();
  const issueKey = extractIssueKey(context);
  const experimentId = String(payload?.experimentId || '').trim();
  const spaceKey = payload?.spaceKey ? String(payload.spaceKey).trim() : '';

  const claim = await storage.getClaim(experimentId);
  if (!claim) {
    throw new Error(`Experiment "${experimentId}" not found.`);
  }
  const receipt = await storage.getReceipt(experimentId);
  const verification = verifyExperiment(claim, receipt);
  await storage.saveAudit(experimentId, verification);

  const storageHtml = buildConfluenceStorageReport(verification, claim, receipt, { issueKey });
  const title = `[Proof Gate ${verification.verdict}] ${experimentId}: ${claim.title || 'Experiment Audit'}`;

  const page = await atlassian.createConfluenceAuditPage({
    spaceKey: spaceKey || undefined,
    title,
    storageHtml
  });

  const state = await buildPanelPayload(storage, issueKey, experimentId);
  return {
    ...state,
    notice: `Published Confluence audit page "${page.title}" in space ${page.spaceKey} (page ID ${page.id}).`
  };
});

exports.handler = resolver.getDefinitions();
