'use strict';

const crypto = require('crypto');

const DEFAULT_EPS = 0.002;
const DEFAULT_METRIC_NAME = 'val_bpb';

/**
 * Recursively canonicalize an object for deterministic JSON hashing.
 */
function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalStringify).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input), 'utf8').digest('hex');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(hash, len = 12) {
  if (!hash) return 'N/A';
  const s = String(hash);
  return s.length > len ? s.slice(0, len) + '...' : s;
}

/**
 * Deterministically verify an Experiment Claim against an Independent Reproduction Receipt.
 *
 * @param {object} claim
 * @param {object|null|undefined} receipt
 * @param {object} [options]
 * @returns {object} structured verification result
 */
function verifyExperiment(claim, receipt, options = {}) {
  if (!claim || typeof claim !== 'object') {
    throw new Error('A valid experiment claim object is required.');
  }

  const experimentId = String(claim.experiment_id || claim.experimentId || 'UNKNOWN');
  const metricName = String(claim.metric_name || options.metricName || DEFAULT_METRIC_NAME);
  const eps = Number.isFinite(Number(claim.eps))
    ? Number(claim.eps)
    : Number.isFinite(Number(options.eps))
      ? Number(options.eps)
      : DEFAULT_EPS;

  const claimedMetric = Number(claim.claimed_metric ?? claim.val_bpb);
  const claimedSteps = Number(claim.steps);
  const claimedDiffHash = String(claim.diff_sha256 || '').trim().toLowerCase();
  const claimedMetricsHash = String(claim.metrics_sha256 || '').trim().toLowerCase();
  const trainerWorkerId = String(claim.trainer_worker_id || '').trim();

  if (!receipt || typeof receipt !== 'object') {
    const core = {
      experiment_id: experimentId,
      verdict: 'NEEDS_REPRO',
      metric_name: metricName,
      eps,
      claimed_metric: claimedMetric,
      reproduced_metric: null,
      metric_delta: null,
      claimed_steps: claimedSteps,
      reproduced_steps: null,
      claimed_diff_sha256: claimedDiffHash,
      reproduced_diff_sha256: null,
      claimed_metrics_sha256: claimedMetricsHash,
      reproduced_metrics_sha256: null,
      trainer_worker_id: trainerWorkerId,
      verifier_worker_id: null,
      checks: {
        receipt_present: false,
        diff_sha256_match: null,
        metrics_sha256_match: null,
        steps_match: null,
        metric_within_eps: null,
        worker_independent: null
      },
      failure_reasons: [
        'Missing independent reproduction receipt; an independent worker must reproduce this experiment before release.'
      ]
    };

    const audit_sha256 = sha256Hex(canonicalStringify(core));
    return {
      ...core,
      audit_sha256,
      summary: `${experimentId}: NEEDS_REPRO — no independent reproduction receipt on file.`
    };
  }

  const reproducedMetric = Number(receipt.reproduced_metric ?? receipt.val_bpb);
  const reproducedSteps = Number(receipt.steps);
  const reproducedDiffHash = String(receipt.diff_sha256 || '').trim().toLowerCase();
  const reproducedMetricsHash = String(receipt.metrics_sha256 || '').trim().toLowerCase();
  const verifierWorkerId = String(receipt.verifier_worker_id || '').trim();

  const metricDelta =
    Number.isFinite(claimedMetric) && Number.isFinite(reproducedMetric)
      ? Number(Math.abs(claimedMetric - reproducedMetric).toFixed(6))
      : null;

  const diffMatch = Boolean(claimedDiffHash && reproducedDiffHash && claimedDiffHash === reproducedDiffHash);
  const metricsMatch = Boolean(claimedMetricsHash && reproducedMetricsHash && claimedMetricsHash === reproducedMetricsHash);
  const stepsMatch = Number.isFinite(claimedSteps) && Number.isFinite(reproducedSteps) && claimedSteps === reproducedSteps;
  const metricWithinEps = metricDelta !== null && metricDelta <= eps;
  const workerIndependent = Boolean(
    trainerWorkerId && verifierWorkerId && trainerWorkerId.toLowerCase() !== verifierWorkerId.toLowerCase()
  );

  const failureReasons = [];

  if (!diffMatch) {
    failureReasons.push(
      `diff_sha256 mismatch: claimed ${shortHash(claimedDiffHash)} vs reproduced ${shortHash(reproducedDiffHash)}`
    );
  }
  if (!metricsMatch) {
    failureReasons.push(
      `metrics_sha256 mismatch: claimed ${shortHash(claimedMetricsHash)} vs reproduced ${shortHash(reproducedMetricsHash)}`
    );
  }
  if (!stepsMatch) {
    failureReasons.push(`steps mismatch: claimed ${claimedSteps} vs reproduced ${reproducedSteps}`);
  }
  if (!metricWithinEps) {
    failureReasons.push(
      `${metricName} drift exceeds tolerance: |${claimedMetric} - ${reproducedMetric}| = ${metricDelta} > eps (${eps})`
    );
  }
  if (!workerIndependent) {
    failureReasons.push(
      `worker independence violation: trainer_worker_id (${trainerWorkerId || 'missing'}) must differ from verifier_worker_id (${verifierWorkerId || 'missing'})`
    );
  }

  const verdict = failureReasons.length === 0 ? 'VERIFIED' : 'MISMATCH';

  const core = {
    experiment_id: experimentId,
    verdict,
    metric_name: metricName,
    eps,
    claimed_metric: claimedMetric,
    reproduced_metric: reproducedMetric,
    metric_delta: metricDelta,
    claimed_steps: claimedSteps,
    reproduced_steps: reproducedSteps,
    claimed_diff_sha256: claimedDiffHash,
    reproduced_diff_sha256: reproducedDiffHash,
    claimed_metrics_sha256: claimedMetricsHash,
    reproduced_metrics_sha256: reproducedMetricsHash,
    trainer_worker_id: trainerWorkerId,
    verifier_worker_id: verifierWorkerId,
    checks: {
      receipt_present: true,
      diff_sha256_match: diffMatch,
      metrics_sha256_match: metricsMatch,
      steps_match: stepsMatch,
      metric_within_eps: metricWithinEps,
      worker_independent: workerIndependent
    },
    failure_reasons: failureReasons
  };

  const audit_sha256 = sha256Hex(canonicalStringify(core));

  const summary =
    verdict === 'VERIFIED'
      ? `${experimentId}: VERIFIED — ${metricName} Δ=${metricDelta} <= ${eps}, hashes & steps match, independent worker (${verifierWorkerId}).`
      : `${experimentId}: MISMATCH (${failureReasons.length} check(s) failed) — ${failureReasons.join('; ')}`;

  return {
    ...core,
    audit_sha256,
    summary
  };
}

function adfText(text, marks) {
  const node = { type: 'text', text: String(text) };
  if (marks && marks.length) node.marks = marks;
  return node;
}

function adfTableCell(text, isHeader = false) {
  return {
    type: isHeader ? 'tableHeader' : 'tableCell',
    content: [
      {
        type: 'paragraph',
        content: [adfText(text, isHeader ? [{ type: 'strong' }] : undefined)]
      }
    ]
  };
}

/**
 * Build a Jira REST API v3 Atlassian Document Format (ADF) comment body.
 */
function buildJiraAdfComment(verification, claim = {}) {
  const badge =
    verification.verdict === 'VERIFIED'
      ? '[VERIFIED]'
      : verification.verdict === 'MISMATCH'
        ? '[MISMATCH]'
        : '[NEEDS_REPRO]';

  const rows = [
    ['Check', 'Claimed', 'Reproduced', 'Result'],
    [
      verification.metric_name,
      String(verification.claimed_metric),
      verification.reproduced_metric === null ? 'N/A' : String(verification.reproduced_metric),
      verification.checks.metric_within_eps === null
        ? 'PENDING'
        : verification.checks.metric_within_eps
          ? `PASS (Δ=${verification.metric_delta} <= ${verification.eps})`
          : `FAIL (Δ=${verification.metric_delta} > ${verification.eps})`
    ],
    [
      'Steps',
      String(verification.claimed_steps),
      verification.reproduced_steps === null ? 'N/A' : String(verification.reproduced_steps),
      verification.checks.steps_match === null ? 'PENDING' : verification.checks.steps_match ? 'PASS' : 'FAIL'
    ],
    [
      'diff_sha256',
      shortHash(verification.claimed_diff_sha256, 16),
      shortHash(verification.reproduced_diff_sha256, 16),
      verification.checks.diff_sha256_match === null
        ? 'PENDING'
        : verification.checks.diff_sha256_match
          ? 'PASS'
          : 'FAIL'
    ],
    [
      'metrics_sha256',
      shortHash(verification.claimed_metrics_sha256, 16),
      shortHash(verification.reproduced_metrics_sha256, 16),
      verification.checks.metrics_sha256_match === null
        ? 'PENDING'
        : verification.checks.metrics_sha256_match
          ? 'PASS'
          : 'FAIL'
    ],
    [
      'Worker Independence',
      verification.trainer_worker_id || 'N/A',
      verification.verifier_worker_id || 'N/A',
      verification.checks.worker_independent === null
        ? 'PENDING'
        : verification.checks.worker_independent
          ? 'PASS'
          : 'FAIL'
    ]
  ];

  const content = [
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [adfText(`Experiment Proof Gate ${badge} — ${verification.experiment_id}`)]
    },
    {
      type: 'paragraph',
      content: [
        adfText(claim.title ? `${claim.title} — ` : '', [{ type: 'strong' }]),
        adfText(verification.summary)
      ]
    },
    {
      type: 'table',
      attrs: { isNumberColumnEnabled: false, layout: 'default' },
      content: rows.map((row, idx) => ({
        type: 'tableRow',
        content: row.map((cell) => adfTableCell(cell, idx === 0))
      }))
    }
  ];

  if (verification.failure_reasons.length > 0) {
    content.push({
      type: 'bulletList',
      content: verification.failure_reasons.map((reason) => ({
        type: 'listItem',
        content: [{ type: 'paragraph', content: [adfText(reason)] }]
      }))
    });
  }

  content.push({
    type: 'paragraph',
    content: [
      adfText('Deterministic Audit SHA-256: ', [{ type: 'strong' }]),
      adfText(verification.audit_sha256, [{ type: 'code' }])
    ]
  });

  return {
    type: 'doc',
    version: 1,
    content
  };
}

/**
 * Build a Confluence Storage Format XHTML audit report.
 */
function buildConfluenceStorageReport(verification, claim = {}, receipt = null, meta = {}) {
  const statusColour =
    verification.verdict === 'VERIFIED'
      ? 'Green'
      : verification.verdict === 'MISMATCH'
        ? 'Red'
        : 'Yellow';

  const issueLine = meta.issueKey
    ? `<p><strong>Linked Jira Issue:</strong> <code>${escapeHtml(meta.issueKey)}</code></p>`
    : '';

  const failuresHtml =
    verification.failure_reasons.length > 0
      ? `<h2>Blocking Reasons</h2><ul>${verification.failure_reasons
          .map((r) => `<li>${escapeHtml(r)}</li>`)
          .join('')}</ul>`
      : '<p>All deterministic proof-gate checks passed with zero discrepancies.</p>';

  const checkLabel = (val) => (val === null ? 'PENDING' : val ? 'PASS' : 'FAIL');

  return [
    `<p><ac:structured-macro ac:name="status"><ac:parameter ac:name="colour">${statusColour}</ac:parameter><ac:parameter ac:name="title">${escapeHtml(verification.verdict)}</ac:parameter></ac:structured-macro> <strong>Experiment Proof Gate Audit Report</strong></p>`,
    `<h1>${escapeHtml(verification.experiment_id)}${claim.title ? ' — ' + escapeHtml(claim.title) : ''}</h1>`,
    `<p>${escapeHtml(verification.summary)}</p>`,
    issueLine,
    `<p><strong>Track:</strong> ${escapeHtml(claim.track || 'autoresearch')} | <strong>Tolerance (eps):</strong> <code>${escapeHtml(verification.eps)}</code> | <strong>Audit SHA-256:</strong> <code>${escapeHtml(verification.audit_sha256)}</code></p>`,
    '<h2>Deterministic Proof Comparison</h2>',
    '<table><thead><tr><th>Check</th><th>Claimed (Trainer)</th><th>Reproduced (Verifier)</th><th>Status</th></tr></thead><tbody>',
    `<tr><td><code>${escapeHtml(verification.metric_name)}</code></td><td>${escapeHtml(verification.claimed_metric)}</td><td>${escapeHtml(verification.reproduced_metric ?? 'N/A')}</td><td>${checkLabel(verification.checks.metric_within_eps)}${verification.metric_delta !== null ? ' (Δ=' + escapeHtml(verification.metric_delta) + ')' : ''}</td></tr>`,
    `<tr><td>Steps</td><td>${escapeHtml(verification.claimed_steps)}</td><td>${escapeHtml(verification.reproduced_steps ?? 'N/A')}</td><td>${checkLabel(verification.checks.steps_match)}</td></tr>`,
    `<tr><td><code>diff_sha256</code></td><td><code>${escapeHtml(verification.claimed_diff_sha256)}</code></td><td><code>${escapeHtml(verification.reproduced_diff_sha256 ?? 'N/A')}</code></td><td>${checkLabel(verification.checks.diff_sha256_match)}</td></tr>`,
    `<tr><td><code>metrics_sha256</code></td><td><code>${escapeHtml(verification.claimed_metrics_sha256)}</code></td><td><code>${escapeHtml(verification.reproduced_metrics_sha256 ?? 'N/A')}</code></td><td>${checkLabel(verification.checks.metrics_sha256_match)}</td></tr>`,
    `<tr><td>Worker Independence</td><td><code>${escapeHtml(verification.trainer_worker_id)}</code></td><td><code>${escapeHtml(verification.verifier_worker_id ?? 'N/A')}</code></td><td>${checkLabel(verification.checks.worker_independent)}</td></tr>`,
    '</tbody></table>',
    failuresHtml,
    receipt && receipt.gpu_name
      ? `<h2>Execution Provenance</h2><p><strong>Trainer GPU:</strong> ${escapeHtml(claim.gpu_name || 'N/A')} | <strong>Verifier GPU:</strong> ${escapeHtml(receipt.gpu_name)} | <strong>Receipt ID:</strong> <code>${escapeHtml(receipt.receipt_id || 'N/A')}</code></p>`
      : ''
  ]
    .filter(Boolean)
    .join('\n');
}

module.exports = {
  DEFAULT_EPS,
  DEFAULT_METRIC_NAME,
  canonicalStringify,
  sha256Hex,
  shortHash,
  verifyExperiment,
  buildJiraAdfComment,
  buildConfluenceStorageReport
};
