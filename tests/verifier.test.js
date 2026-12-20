'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  verifyExperiment,
  buildJiraAdfComment,
  buildConfluenceStorageReport
} = require('../src/verifier');
const { DEMO_EXPERIMENTS, getDemoScenarioById } = require('../src/demoData');

test('EXP-2026-001 returns VERIFIED with deterministic audit_sha256', () => {
  const scenario = getDemoScenarioById('EXP-2026-001');
  const res1 = verifyExperiment(scenario.claim, scenario.receipt);
  const res2 = verifyExperiment(scenario.claim, scenario.receipt);

  assert.equal(res1.verdict, 'VERIFIED');
  assert.equal(res1.metric_delta, 0.0008);
  assert.equal(res1.checks.diff_sha256_match, true);
  assert.equal(res1.checks.metrics_sha256_match, true);
  assert.equal(res1.checks.steps_match, true);
  assert.equal(res1.checks.metric_within_eps, true);
  assert.equal(res1.checks.worker_independent, true);
  assert.equal(res1.failure_reasons.length, 0);
  assert.match(res1.audit_sha256, /^[0-9a-f]{64}$/);
  assert.equal(res1.audit_sha256, res2.audit_sha256);
});

test('EXP-2026-002 returns MISMATCH on metric drift > eps', () => {
  const scenario = getDemoScenarioById('EXP-2026-002');
  const res = verifyExperiment(scenario.claim, scenario.receipt);

  assert.equal(res.verdict, 'MISMATCH');
  assert.equal(res.metric_delta, 0.0115);
  assert.equal(res.checks.metric_within_eps, false);
  assert.equal(res.checks.diff_sha256_match, true);
  assert.equal(res.failure_reasons.length, 1);
  assert.match(res.failure_reasons[0], /val_bpb drift exceeds tolerance/);
});

test('EXP-2026-003 returns MISMATCH on diff_sha256 mismatch', () => {
  const scenario = getDemoScenarioById('EXP-2026-003');
  const res = verifyExperiment(scenario.claim, scenario.receipt);

  assert.equal(res.verdict, 'MISMATCH');
  assert.equal(res.checks.diff_sha256_match, false);
  assert.equal(res.checks.metric_within_eps, true);
  assert.equal(res.failure_reasons.length, 1);
  assert.match(res.failure_reasons[0], /diff_sha256 mismatch/);
});

test('EXP-2026-004 returns NEEDS_REPRO when receipt is missing', () => {
  const scenario = getDemoScenarioById('EXP-2026-004');
  const res = verifyExperiment(scenario.claim, scenario.receipt);

  assert.equal(res.verdict, 'NEEDS_REPRO');
  assert.equal(res.checks.receipt_present, false);
  assert.equal(res.reproduced_metric, null);
  assert.equal(res.failure_reasons.length, 1);
  assert.match(res.failure_reasons[0], /Missing independent reproduction receipt/);
});

test('Flags worker independence violation, steps mismatch, and metrics_sha256 mismatch together', () => {
  const base = getDemoScenarioById('EXP-2026-001');
  const badReceipt = {
    ...base.receipt,
    verifier_worker_id: base.claim.trainer_worker_id,
    steps: 450,
    metrics_sha256: '0000000000000000000000000000000000000000000000000000000000000000'
  };

  const res = verifyExperiment(base.claim, badReceipt);
  assert.equal(res.verdict, 'MISMATCH');
  assert.equal(res.checks.worker_independent, false);
  assert.equal(res.checks.steps_match, false);
  assert.equal(res.checks.metrics_sha256_match, false);
  assert.equal(res.failure_reasons.length, 3);
});

test('buildJiraAdfComment produces valid ADF doc with verdict, table, and audit_sha256', () => {
  const scenario = getDemoScenarioById('EXP-2026-002');
  const verification = verifyExperiment(scenario.claim, scenario.receipt);
  const adf = buildJiraAdfComment(verification, scenario.claim);

  assert.equal(adf.type, 'doc');
  assert.equal(adf.version, 1);
  assert.ok(Array.isArray(adf.content));
  const json = JSON.stringify(adf);
  assert.ok(json.includes("[MISMATCH]"));
  assert.match(json, /EXP-2026-002/);
  assert.ok(json.includes(verification.audit_sha256));
  assert.ok(adf.content.some((node) => node.type === 'table'));
  assert.ok(adf.content.some((node) => node.type === 'bulletList'));
});

test('buildConfluenceStorageReport produces XHTML with status macro, table, and escaped content', () => {
  const scenario = getDemoScenarioById('EXP-2026-001');
  const verification = verifyExperiment(scenario.claim, scenario.receipt);
  const html = buildConfluenceStorageReport(verification, scenario.claim, scenario.receipt, {
    issueKey: 'PROJ-42'
  });

  assert.match(html, /ac:name="status"/);
  assert.ok(html.includes('<ac:parameter ac:name="colour">Green</ac:parameter>'));
  assert.match(html, /PROJ-42/);
  assert.ok(html.includes(verification.audit_sha256));
  assert.match(html, /<table>/);
  assert.equal(DEMO_EXPERIMENTS.length, 4);
});
