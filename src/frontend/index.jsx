import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  ButtonGroup,
  Code,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  Textfield
} from '@forge/react';
import { invoke } from '@forge/bridge';

function verdictAppearance(verdict) {
  if (verdict === 'VERIFIED') return 'success';
  if (verdict === 'MISMATCH') return 'removed';
  return 'inprogress';
}

function sectionAppearance(verdict) {
  if (verdict === 'VERIFIED') return 'success';
  if (verdict === 'MISMATCH') return 'error';
  return 'warning';
}

function checkLozenge(val) {
  if (val === null || val === undefined) {
    return <Lozenge appearance="inprogress">PENDING</Lozenge>;
  }
  return val ? (
    <Lozenge appearance="success">PASS</Lozenge>
  ) : (
    <Lozenge appearance="removed">FAIL</Lozenge>
  );
}

function shortHash(value) {
  if (!value) return 'N/A';
  const str = String(value);
  return str.length > 16 ? str.slice(0, 16) + '...' : str;
}

const App = () => {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(null);
  const [spaceKey, setSpaceKey] = useState('');
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  const loadState = async (experimentId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await invoke('getPanelState', experimentId ? { experimentId } : {});
      setState(res);
    } catch (e) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const runAction = async (actionName, payload = {}) => {
    setBusyAction(actionName);
    setError(null);
    setNotice(null);
    try {
      const res = await invoke(actionName, payload);
      setState(res);
      if (res.notice) setNotice(res.notice);
    } catch (e) {
      setError(e?.message || String(e));
    } finally {
      setBusyAction(null);
    }
  };

  if (loading && !state) {
    return (
      <Inline alignBlock="center" space="space.100">
        <Spinner size="medium" />
        <Text>Loading Experiment Proof Gate...</Text>
      </Inline>
    );
  }

  const experiments = state?.experiments || [];
  const selectedId = state?.selectedExperimentId || '';
  const claim = state?.claim;
  const verification = state?.verification;

  const selectOptions = experiments.map((exp) => ({
    label: `${exp.experiment_id} [${exp.verdict}] — ${exp.title}`,
    value: exp.experiment_id
  }));

  const selectedOption = selectOptions.find((o) => o.value === selectedId) || null;

  const tableHead = {
    cells: [
      { key: 'check', content: 'Proof Check' },
      { key: 'claimed', content: 'Claimed (Trainer)' },
      { key: 'reproduced', content: 'Reproduced (Verifier)' },
      { key: 'status', content: 'Status' }
    ]
  };

  const tableRows = verification
    ? [
        {
          key: 'metric',
          cells: [
            { key: 'c', content: <Code>{verification.metric_name}</Code> },
            { key: 'cl', content: String(verification.claimed_metric) },
            {
              key: 're',
              content:
                verification.reproduced_metric === null
                  ? 'Awaiting receipt'
                  : `${verification.reproduced_metric} (Δ=${verification.metric_delta}, eps=${verification.eps})`
            },
            { key: 'st', content: checkLozenge(verification.checks.metric_within_eps) }
          ]
        },
        {
          key: 'steps',
          cells: [
            { key: 'c', content: 'Fixed Steps' },
            { key: 'cl', content: String(verification.claimed_steps) },
            {
              key: 're',
              content:
                verification.reproduced_steps === null
                  ? 'Awaiting receipt'
                  : String(verification.reproduced_steps)
            },
            { key: 'st', content: checkLozenge(verification.checks.steps_match) }
          ]
        },
        {
          key: 'diff_hash',
          cells: [
            { key: 'c', content: <Code>diff_sha256</Code> },
            { key: 'cl', content: <Code>{shortHash(verification.claimed_diff_sha256)}</Code> },
            { key: 're', content: <Code>{shortHash(verification.reproduced_diff_sha256)}</Code> },
            { key: 'st', content: checkLozenge(verification.checks.diff_sha256_match) }
          ]
        },
        {
          key: 'metrics_hash',
          cells: [
            { key: 'c', content: <Code>metrics_sha256</Code> },
            { key: 'cl', content: <Code>{shortHash(verification.claimed_metrics_sha256)}</Code> },
            { key: 're', content: <Code>{shortHash(verification.reproduced_metrics_sha256)}</Code> },
            { key: 'st', content: checkLozenge(verification.checks.metrics_sha256_match) }
          ]
        },
        {
          key: 'independence',
          cells: [
            { key: 'c', content: 'Worker Independence' },
            { key: 'cl', content: <Code>{verification.trainer_worker_id || 'N/A'}</Code> },
            { key: 're', content: <Code>{verification.verifier_worker_id || 'Awaiting verifier'}</Code> },
            { key: 'st', content: checkLozenge(verification.checks.worker_independent) }
          ]
        }
      ]
    : [];

  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.100" alignBlock="center">
          <Heading as="h3">Experiment Proof Gate</Heading>
          {verification && (
            <Lozenge appearance={verdictAppearance(verification.verdict)} isBold>
              {verification.verdict}
            </Lozenge>
          )}
        </Inline>
        {claim?.track && <Badge>{claim.track}</Badge>}
      </Inline>

      {error && (
        <SectionMessage appearance="error" title="Action Error">
          <Text>{error}</Text>
        </SectionMessage>
      )}

      {notice && (
        <SectionMessage appearance="information" title="Proof Gate Update">
          <Text>{notice}</Text>
        </SectionMessage>
      )}

      <Box>
        <Label labelFor="experiment-select">Demo Scenario Bound to This Issue</Label>
        <Select
          inputId="experiment-select"
          options={selectOptions}
          value={selectedOption}
          isDisabled={Boolean(busyAction)}
          onChange={(opt) => {
            if (opt?.value) {
              runAction('selectExperiment', { experimentId: opt.value });
            }
          }}
        />
      </Box>

      {verification && (
        <SectionMessage
          appearance={sectionAppearance(verification.verdict)}
          title={`${verification.experiment_id} — ${claim?.title || 'Experiment Claim'}`}
        >
          <Stack space="space.100">
            <Text>{verification.summary}</Text>
            {verification.failure_reasons.length > 0 && (
              <Stack space="space.050">
                {verification.failure_reasons.map((reason, idx) => (
                  <Text key={idx}>• {reason}</Text>
                ))}
              </Stack>
            )}
            <Text>
              Audit SHA-256: <Code>{verification.audit_sha256}</Code>
            </Text>
          </Stack>
        </SectionMessage>
      )}

      {verification && (
        <DynamicTable head={tableHead} rows={tableRows} />
      )}

      <Stack space="space.100">
        <Box>
          <Label labelFor="confluence-space-key">Confluence Space Key (optional — defaults to first accessible space)</Label>
          <Textfield
            id="confluence-space-key"
            placeholder="e.g. ENG or RESEARCH"
            value={spaceKey}
            onChange={(e) => setSpaceKey(e.target.value)}
          />
        </Box>

        <ButtonGroup>
          <Button
            appearance="primary"
            isDisabled={!selectedId || Boolean(busyAction)}
            onClick={() => runAction('runVerification', { experimentId: selectedId })}
          >
            {busyAction === 'runVerification' ? 'Verifying...' : 'Run Verification'}
          </Button>
          <Button
            appearance="default"
            isDisabled={!selectedId || Boolean(busyAction)}
            onClick={() => runAction('postVerdictComment', { experimentId: selectedId })}
          >
            {busyAction === 'postVerdictComment' ? 'Posting...' : 'Post Verdict Comment to Jira'}
          </Button>
          <Button
            appearance="default"
            isDisabled={!selectedId || Boolean(busyAction)}
            onClick={() =>
              runAction('publishConfluenceReport', {
                experimentId: selectedId,
                spaceKey: spaceKey.trim() || undefined
              })
            }
          >
            {busyAction === 'publishConfluenceReport' ? 'Publishing...' : 'Publish Confluence Audit Report'}
          </Button>
          <Button
            appearance="subtle"
            isDisabled={Boolean(busyAction)}
            onClick={() => runAction('seedDemoData')}
          >
            {busyAction === 'seedDemoData' ? 'Seeding...' : 'Seed Demo Receipts'}
          </Button>
        </ButtonGroup>
      </Stack>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
