'use strict';

function getForgeApi() {
  return require('@forge/api');
}

/**
 * Post a structured ADF verdict comment to a Jira issue.
 */
async function postJiraComment(issueKey, adfBody, apiClient) {
  if (!issueKey) {
    throw new Error('issueKey is required to post a Jira comment.');
  }
  const forgeApi = apiClient || getForgeApi();
  const { default: api, route } = forgeApi;

  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ body: adfBody })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Jira comment failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return {
    id: data.id,
    issueKey,
    self: data.self || null
  };
}

/**
 * Resolve a Confluence Space ID by spaceKey (or return the first available space).
 */
async function resolveConfluenceSpace(spaceKey, apiClient) {
  const forgeApi = apiClient || getForgeApi();
  const { default: api, route } = forgeApi;

  const targetRoute = spaceKey
    ? route`/wiki/api/v2/spaces?keys=${spaceKey}&limit=1`
    : route`/wiki/api/v2/spaces?limit=1`;

  const response = await api.asUser().requestConfluence(targetRoute, {
    headers: { Accept: 'application/json' }
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Confluence space lookup failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const space = data.results && data.results[0];
  if (!space) {
    throw new Error(
      spaceKey
        ? `Confluence space "${spaceKey}" was not found or is not accessible.`
        : 'No accessible Confluence space found on this site.'
    );
  }
  return { id: String(space.id), key: space.key, name: space.name };
}

/**
 * Create a Confluence page in Storage Format containing the audit report.
 */
async function createConfluenceAuditPage({ spaceKey, title, storageHtml }, apiClient) {
  const forgeApi = apiClient || getForgeApi();
  const { default: api, route } = forgeApi;

  const space = await resolveConfluenceSpace(spaceKey, forgeApi);
  const uniqueTitle = `${title} (${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC)`;

  const response = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      spaceId: space.id,
      status: 'current',
      title: uniqueTitle,
      body: {
        representation: 'storage',
        value: storageHtml
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Confluence page creation failed (${response.status}): ${errText}`);
  }

  const page = await response.json();
  return {
    id: page.id,
    title: page.title,
    spaceKey: space.key,
    webUrl: (page._links && (page._links.webui || page._links.tinyui)) || null
  };
}

module.exports = {
  postJiraComment,
  resolveConfluenceSpace,
  createConfluenceAuditPage
};
