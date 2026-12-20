'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createMemoryKvs, createStorage } = require('../src/storage');
const { createActionHandlers } = require('../src/rovo/actions');

function setupHarness() {
  const kvs = createMemoryKvs();
  const storage = createStorage(kvs);
  const calls = { jiraComments: [], confluencePages: [] };

  const atlassian = {
    async postJiraComment(issueKey, adfBody) {
      const record = { id: String(1000 + calls.jiraComments.length + 1), issueKey, adfBody };
      calls.jiraComments.push(record);
      return { id: record.id, issueKey, self: `https://example.atlassian.net/rest/api/3/comment/${record.id}` };
    },
    async createConfluenceAuditPage({ spaceKey, title, storageHtml }) {
      const record = {
        id: String(5000 + calls.confluencePages.length + 1),
        spaceKey: spaceKey || 'ENG',
        title,
        storageHtml
      };
      calls.confluencePages.push(record);
      return {
        id: record.id,
        title: record.title,
        spaceKey: record.spaceKey,
        webUrl: `/wiki/spaces/${record.spaceKey}/pages/${record.id}`
      };
    }
  };

  const actions = createActionHandlers({ storage, atlassian });
  return { kvs, storage, calls, actions };
}

test('seedDemoData is idempotent and preserves existing claims when force=false', async () => {
  const { storage } = setupHarness();
  const first = await storage.seedDemoData();
  assert.equal(first.seededCount, 4);
  assert.equal(first.totalExperiments, 4);

  const second = await storage.seedDemoData();
  assert.equal(second.seededCount, 0);
  assert.equal(second.totalExperiments, 4);
});

test('verifyExperimentAction verifies EXP-2026-001, binds issue, and posts Jira comment when requested', async () => {
  const { actions, storage, calls } = setupHarness();

  const res = await actions.verifyExperimentAction({
    experimentId: 'EXP-2026-001',
    issueKey: 'DEV-101',
    postComment: true
  });

  assert.equal(res.ok, true);
  assert.equal(res.verdict, 'VERIFIED');
  assert.equal(calls.jiraComments.length, 1);
  assert.equal(calls.jiraComments[0].issueKey, 'DEV-101');

  const binding = await storage.getIssueExperiment('DEV-101');
  assert.equal(binding.experimentId, 'EXP-2026-001');

  const savedAudit = await storage.getAudit('EXP-2026-001');
  assert.equal(savedAudit.verdict, 'VERIFIED');
});

test('listUnverifiedClaimsAction filters out VERIFIED by default and includes all when requested', async () => {
  const { actions } = setupHarness();

  const unverified = await actions.listUnverifiedClaimsAction({});
  assert.equal(unverified.ok, true);
  assert.equal(unverified.total, 3);
  assert.deepEqual(
    unverified.claims.map((c) => c.experiment_id).sort(),
    ['EXP-2026-002', 'EXP-2026-003', 'EXP-2026-004']
  );

  const all = await actions.listUnverifiedClaimsAction({ includeVerified: true });
  assert.equal(all.ok, true);
  assert.equal(all.total, 4);
});

test('getExperimentReceiptAction returns claim, receipt, and verification or error for unknown ID', async () => {
  const { actions } = setupHarness();

  const okRes = await actions.getExperimentReceiptAction({ experimentId: 'EXP-2026-003' });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.claim.experiment_id, 'EXP-2026-003');
  assert.equal(okRes.receipt.receipt_id, 'RCPT-2026-003-V1');
  assert.equal(okRes.verification.verdict, 'MISMATCH');

  const missing = await actions.getExperimentReceiptAction({ experimentId: 'EXP-DOES-NOT-EXIST' });
  assert.equal(missing.ok, false);
  assert.match(missing.error, /not found/);
});

test('publishAuditReportAction generates and publishes a Confluence audit page', async () => {
  const { actions, calls } = setupHarness();

  const res = await actions.publishAuditReportAction({
    experimentId: 'EXP-2026-002',
    spaceKey: 'MLOPS',
    issueKey: 'DEV-202'
  });

  assert.equal(res.ok, true);
  assert.equal(res.verdict, 'MISMATCH');
  assert.equal(res.page.spaceKey, 'MLOPS');
  assert.equal(calls.confluencePages.length, 1);
  assert.ok(calls.confluencePages[0].title.includes("[Proof Gate MISMATCH] EXP-2026-002"));
  assert.match(calls.confluencePages[0].storageHtml, /DEV-202/);
});
