'use strict';

const {
  verifyExperiment,
  buildJiraAdfComment,
  buildConfluenceStorageReport
} = require('../verifier');
const { createStorage } = require('../storage');
const defaultAtlassian = require('../atlassian');

/**
 * Create Rovo Agent & MCP action handlers with injectable dependencies for testing.
 */
function createActionHandlers({ storage: injectedStorage, atlassian: injectedAtlassian } = {}) {
  const getStorage = () => injectedStorage || createStorage();
  const atlassian = injectedAtlassian || defaultAtlassian;

  async function ensureSeeded(storage) {
    const idx = await storage.getIndex();
    if (idx.length === 0) {
      await storage.seedDemoData();
    }
  }

  async function verifyExperimentAction(payload = {}) {
    const storage = getStorage();
    await ensureSeeded(storage);

    const experimentId = String(payload.experimentId || payload.experiment_id || '').trim();
    if (!experimentId) {
      return {
        ok: false,
        error: 'experimentId is required (e.g., EXP-2026-001).'
      };
    }

    const claim = await storage.getClaim(experimentId);
    if (!claim) {
      const idx = await storage.getIndex();
      return {
        ok: false,
        error: `Experiment "${experimentId}" not found. Available experiments: ${idx.join(', ')}`
      };
    }

    const receipt = await storage.getReceipt(experimentId);
    const verification = verifyExperiment(claim, receipt);
    const savedAudit = await storage.saveAudit(experimentId, verification);

    const issueKey = payload.issueKey ? String(payload.issueKey).trim() : null;
    if (issueKey) {
      await storage.bindIssueToExperiment(issueKey, experimentId);
    }

    let jiraComment = null;
    if (issueKey && payload.postComment) {
      const adf = buildJiraAdfComment(verification, claim);
      jiraComment = await atlassian.postJiraComment(issueKey, adf);
    }

    return {
      ok: true,
      experiment_id: experimentId,
      title: claim.title || experimentId,
      verdict: verification.verdict,
      summary: verification.summary,
      verification: savedAudit,
      jiraComment
    };
  }

  async function listUnverifiedClaimsAction(payload = {}) {
    const storage = getStorage();
    await ensureSeeded(storage);

    const includeVerified = Boolean(payload.includeVerified);
    const all = await storage.listExperiments();

    const items = all.map(({ experiment_id, claim, receipt, audit }) => {
      const latest = audit || verifyExperiment(claim, receipt);
      return {
        experiment_id,
        title: claim.title || experiment_id,
        track: claim.track || 'autoresearch',
        verdict: latest.verdict,
        metric_name: latest.metric_name,
        claimed_metric: latest.claimed_metric,
        reproduced_metric: latest.reproduced_metric,
        metric_delta: latest.metric_delta,
        eps: latest.eps,
        failure_reasons: latest.failure_reasons,
        audit_sha256: latest.audit_sha256
      };
    });

    const filtered = includeVerified ? items : items.filter((i) => i.verdict !== 'VERIFIED');

    return {
      ok: true,
      total: filtered.length,
      includeVerified,
      claims: filtered
    };
  }

  async function getExperimentReceiptAction(payload = {}) {
    const storage = getStorage();
    await ensureSeeded(storage);

    const experimentId = String(payload.experimentId || payload.experiment_id || '').trim();
    if (!experimentId) {
      return {
        ok: false,
        error: 'experimentId is required.'
      };
    }

    const [claim, receipt, audit] = await Promise.all([
      storage.getClaim(experimentId),
      storage.getReceipt(experimentId),
      storage.getAudit(experimentId)
    ]);

    if (!claim) {
      return {
        ok: false,
        error: `Experiment "${experimentId}" not found.`
      };
    }

    const verification = audit || verifyExperiment(claim, receipt);

    return {
      ok: true,
      experiment_id: experimentId,
      claim,
      receipt,
      verification
    };
  }

  async function publishAuditReportAction(payload = {}) {
    const storage = getStorage();
    await ensureSeeded(storage);

    const experimentId = String(payload.experimentId || payload.experiment_id || '').trim();
    if (!experimentId) {
      return {
        ok: false,
        error: 'experimentId is required.'
      };
    }

    const claim = await storage.getClaim(experimentId);
    if (!claim) {
      return {
        ok: false,
        error: `Experiment "${experimentId}" not found.`
      };
    }

    const receipt = await storage.getReceipt(experimentId);
    const verification = verifyExperiment(claim, receipt);
    await storage.saveAudit(experimentId, verification);

    const spaceKey = payload.spaceKey ? String(payload.spaceKey).trim() : '';
    const issueKey = payload.issueKey ? String(payload.issueKey).trim() : '';

    const storageHtml = buildConfluenceStorageReport(verification, claim, receipt, { issueKey });
    const title = `[Proof Gate ${verification.verdict}] ${experimentId}: ${claim.title || 'Experiment Audit'}`;

    const page = await atlassian.createConfluenceAuditPage({
      spaceKey: spaceKey || undefined,
      title,
      storageHtml
    });

    return {
      ok: true,
      experiment_id: experimentId,
      verdict: verification.verdict,
      audit_sha256: verification.audit_sha256,
      page
    };
  }

  return {
    verifyExperimentAction,
    listUnverifiedClaimsAction,
    getExperimentReceiptAction,
    publishAuditReportAction
  };
}

const defaultHandlers = createActionHandlers();

module.exports = {
  createActionHandlers,
  ...defaultHandlers
};
