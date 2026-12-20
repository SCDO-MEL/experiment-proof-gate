'use strict';

/**
 * Sanitized demo scenarios inspired by distributed AI/ML experiment reproduction
 * (TRAIN -> independent VERIFY). Zero real IPs, ports, credentials, or private hosts.
 */
const DEMO_EXPERIMENTS = [
  {
    experiment_id: 'EXP-2026-001',
    title: 'FlashAttention-3 Triton Kernel + Muon Optimizer',
    track: 'autoresearch',
    campaign: 'gpt-small-fixed-step-v2',
    description:
      'Replaces baseline attention block with fused FlashAttention-3 Triton kernel and tunes Muon momentum schedule over 500 fixed training steps.',
    claim: {
      experiment_id: 'EXP-2026-001',
      title: 'FlashAttention-3 Triton Kernel + Muon Optimizer',
      track: 'autoresearch',
      metric_name: 'val_bpb',
      claimed_metric: 1.142,
      baseline_metric: 1.1585,
      eps: 0.002,
      steps: 500,
      seed: 42,
      diff_sha256: 'a3f8c2d1904b7e651c20f98ab4531d0e7c89b2a14f6e3d2c1b0a9f8e7d6c5b4a',
      metrics_sha256: '91e4b7c02a5d8f134e6b9c0a2d5f8e1b4c7a0d3f6e9b2c5a8d1f4e7b0c3a6d9e',
      trainer_worker_id: 'worker-trainer-alpha',
      gpu_name: 'Accelerator-24G-NodeA (Sandbox Pool A)',
      submitted_at: '2026-12-19T10:15:00Z'
    },
    receipt: {
      receipt_id: 'RCPT-2026-001-V1',
      experiment_id: 'EXP-2026-001',
      reproduced_metric: 1.1428,
      steps: 500,
      seed: 42,
      diff_sha256: 'a3f8c2d1904b7e651c20f98ab4531d0e7c89b2a14f6e3d2c1b0a9f8e7d6c5b4a',
      metrics_sha256: '91e4b7c02a5d8f134e6b9c0a2d5f8e1b4c7a0d3f6e9b2c5a8d1f4e7b0c3a6d9e',
      verifier_worker_id: 'worker-verifier-beta',
      gpu_name: 'Accelerator-40G-NodeB (Independent Verifier Pool B)',
      verified_at: '2026-12-19T10:24:00Z'
    }
  },
  {
    experiment_id: 'EXP-2026-002',
    title: 'FP8 KV-Cache Quantization under Fixed-Step Eval',
    track: 'kernelbench',
    campaign: 'kv-cache-fp8-sweep',
    description:
      'Applies dynamic per-head FP8 scaling to KV cache during validation; independent verifier observed metric drift beyond eps=0.002.',
    claim: {
      experiment_id: 'EXP-2026-002',
      title: 'FP8 KV-Cache Quantization under Fixed-Step Eval',
      track: 'kernelbench',
      metric_name: 'val_bpb',
      claimed_metric: 1.118,
      baseline_metric: 1.142,
      eps: 0.002,
      steps: 500,
      seed: 42,
      diff_sha256: '4b91d8e3f205a6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1',
      metrics_sha256: '7c2e5a8d1f4b7e0c3a6d9f2b5e8c1a4d7f0b3e6c9a2d5f8b1e4c7a0d3f6b9e2c',
      trainer_worker_id: 'worker-trainer-gamma',
      gpu_name: 'Accelerator-48G-NodeA (Sandbox Pool A)',
      submitted_at: '2026-12-19T11:30:00Z'
    },
    receipt: {
      receipt_id: 'RCPT-2026-002-V1',
      experiment_id: 'EXP-2026-002',
      reproduced_metric: 1.1295,
      steps: 500,
      seed: 42,
      diff_sha256: '4b91d8e3f205a6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1',
      metrics_sha256: '7c2e5a8d1f4b7e0c3a6d9f2b5e8c1a4d7f0b3e6c9a2d5f8b1e4c7a0d3f6b9e2c',
      verifier_worker_id: 'worker-verifier-delta',
      gpu_name: 'Accelerator-80G-NodeB (Independent Verifier Pool B)',
      verified_at: '2026-12-19T11:42:00Z'
    }
  },
  {
    experiment_id: 'EXP-2026-003',
    title: 'Speculative Decoding Draft Head (2-Layer)',
    track: 'openevolve',
    campaign: 'draft-head-evolution',
    description:
      'Candidate patch claimed improved validation bits-per-byte, but verifier reconstructed a different diff_sha256 than declared in the claim.',
    claim: {
      experiment_id: 'EXP-2026-003',
      title: 'Speculative Decoding Draft Head (2-Layer)',
      track: 'openevolve',
      metric_name: 'val_bpb',
      claimed_metric: 1.135,
      baseline_metric: 1.142,
      eps: 0.002,
      steps: 500,
      seed: 42,
      diff_sha256: 'e1d2c3b4a5968778695a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e',
      metrics_sha256: '3f6a9c2e5b8d1a4c7f0e3b6a9d2c5f8e1b4a7d0c3f6e9b2a5d8c1f4e7b0a3d6c',
      trainer_worker_id: 'worker-trainer-epsilon',
      gpu_name: 'Accelerator-24G-NodeA (Sandbox Pool A)',
      submitted_at: '2026-12-19T13:05:00Z'
    },
    receipt: {
      receipt_id: 'RCPT-2026-003-V1',
      experiment_id: 'EXP-2026-003',
      reproduced_metric: 1.1354,
      steps: 500,
      seed: 42,
      diff_sha256: '9999c3b4a5968778695a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c0000',
      metrics_sha256: '3f6a9c2e5b8d1a4c7f0e3b6a9d2c5f8e1b4a7d0c3f6e9b2a5d8c1f4e7b0a3d6c',
      verifier_worker_id: 'worker-verifier-zeta',
      gpu_name: 'Accelerator-80G-NodeB (Independent Verifier Pool B)',
      verified_at: '2026-12-19T13:19:00Z'
    }
  },
  {
    experiment_id: 'EXP-2026-004',
    title: 'Sparse MoE Router Load-Balancing Loss',
    track: 'autoresearch-mlx',
    campaign: 'moe-aux-loss-tuning',
    description:
      'Adds auxiliary load-balancing loss for 8-expert router. Claim has been submitted, awaiting independent verifier worker receipt.',
    claim: {
      experiment_id: 'EXP-2026-004',
      title: 'Sparse MoE Router Load-Balancing Loss',
      track: 'autoresearch-mlx',
      metric_name: 'val_bpb',
      claimed_metric: 1.1275,
      baseline_metric: 1.142,
      eps: 0.002,
      steps: 500,
      seed: 42,
      diff_sha256: '5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b',
      metrics_sha256: '8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c',
      trainer_worker_id: 'worker-trainer-eta',
      gpu_name: 'Accelerator-64G-NodeC (Sandbox Pool C)',
      submitted_at: '2026-12-19T14:50:00Z'
    },
    receipt: null
  }
];

function getDemoScenarioById(experimentId) {
  return DEMO_EXPERIMENTS.find((item) => item.experiment_id === experimentId) || null;
}

module.exports = {
  DEMO_EXPERIMENTS,
  getDemoScenarioById
};
