'use strict';

const { DEMO_EXPERIMENTS } = require('./demoData');

const KEYS = {
  INDEX: 'epg:index',
  claim: (id) => `epg:claim:${id}`,
  receipt: (id) => `epg:receipt:${id}`,
  audit: (id) => `epg:audit:${id}`,
  issueLink: (issueKey) => `epg:issue:${issueKey}`
};

function getDefaultKvs() {
  const { kvs } = require('@forge/kvs');
  return kvs;
}

/**
 * Create a lightweight in-memory KVS adapter for unit tests.
 */
function createMemoryKvs() {
  const map = new Map();
  return {
    async get(key) {
      return map.has(key) ? JSON.parse(JSON.stringify(map.get(key))) : undefined;
    },
    async set(key, value) {
      map.set(key, JSON.parse(JSON.stringify(value)));
    },
    async delete(key) {
      map.delete(key);
    },
    _dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

function createStorage(kvsClient) {
  const store = kvsClient || getDefaultKvs();

  async function getIndex() {
    const idx = await store.get(KEYS.INDEX);
    return Array.isArray(idx) ? idx : [];
  }

  async function ensureInIndex(experimentId) {
    const idx = await getIndex();
    if (!idx.includes(experimentId)) {
      idx.push(experimentId);
      await store.set(KEYS.INDEX, idx);
    }
    return idx;
  }

  async function saveClaim(claim) {
    const id = claim.experiment_id;
    await store.set(KEYS.claim(id), claim);
    await ensureInIndex(id);
    return claim;
  }

  async function saveReceipt(experimentId, receipt) {
    if (receipt === null || receipt === undefined) {
      await store.delete(KEYS.receipt(experimentId));
      return null;
    }
    await store.set(KEYS.receipt(experimentId), receipt);
    await ensureInIndex(experimentId);
    return receipt;
  }

  async function getClaim(experimentId) {
    return (await store.get(KEYS.claim(experimentId))) || null;
  }

  async function getReceipt(experimentId) {
    return (await store.get(KEYS.receipt(experimentId))) || null;
  }

  async function saveAudit(experimentId, auditRecord) {
    const record = {
      ...auditRecord,
      recorded_at: new Date().toISOString()
    };
    await store.set(KEYS.audit(experimentId), record);
    return record;
  }

  async function getAudit(experimentId) {
    return (await store.get(KEYS.audit(experimentId))) || null;
  }

  async function bindIssueToExperiment(issueKey, experimentId) {
    if (!issueKey) return null;
    const binding = {
      issueKey,
      experimentId,
      updatedAt: new Date().toISOString()
    };
    await store.set(KEYS.issueLink(issueKey), binding);
    return binding;
  }

  async function getIssueExperiment(issueKey) {
    if (!issueKey) return null;
    return (await store.get(KEYS.issueLink(issueKey))) || null;
  }

  /**
   * Idempotently seed the 4 sanitized demo scenarios into Forge KVS.
   * When force=false, existing claims/receipts are preserved.
   */
  async function seedDemoData({ force = false } = {}) {
    let seededCount = 0;
    for (const item of DEMO_EXPERIMENTS) {
      const existing = await getClaim(item.experiment_id);
      if (!existing || force) {
        await saveClaim(item.claim);
        await saveReceipt(item.experiment_id, item.receipt);
        if (force) {
          await store.delete(KEYS.audit(item.experiment_id));
        }
        seededCount += 1;
      }
    }
    const ids = await getIndex();
    return {
      seededCount,
      totalExperiments: ids.length,
      experimentIds: ids
    };
  }

  async function listExperiments() {
    let ids = await getIndex();
    if (ids.length === 0) {
      await seedDemoData();
      ids = await getIndex();
    }
    const records = await Promise.all(
      ids.map(async (id) => {
        const [claim, receipt, audit] = await Promise.all([
          getClaim(id),
          getReceipt(id),
          getAudit(id)
        ]);
        return { experiment_id: id, claim, receipt, audit };
      })
    );
    return records.filter((r) => r.claim);
  }

  return {
    getIndex,
    saveClaim,
    saveReceipt,
    getClaim,
    getReceipt,
    saveAudit,
    getAudit,
    bindIssueToExperiment,
    getIssueExperiment,
    seedDemoData,
    listExperiments
  };
}

module.exports = {
  KEYS,
  createMemoryKvs,
  createStorage
};
