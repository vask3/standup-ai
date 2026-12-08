import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';
import { DEFAULT_SITE_CONTENT } from '../src/site-content.js';

test('owners and managers can manage private content and reports; members cannot', async t => {
  const originalFetch = globalThis.fetch;
  const values = new Map();
  let projectRole = 'owner';
  const token = 'eyJzdWIiOiJ1c2VyIn0=.c2lnbmF0dXJl';
  const env = {
    KV: {
      async get(key) { return values.get(key) ?? null; },
      async put(key, value) { values.set(key, value); },
      async delete(key) { values.delete(key); },
      async list({ prefix }) {
        return {
          keys: [...values.keys()].filter(key => key.startsWith(prefix)).map(name => ({ name })),
          list_complete: true,
        };
      },
    },
  };
  globalThis.fetch = async (url, options) => {
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://auth.vasko.blog');
    assert.equal(parsed.pathname, '/api/verify');
    assert.equal(parsed.searchParams.get('project'), 'standup');
    assert.equal(options.cache, 'no-store');
    return Response.json({
      valid: true,
      user: { id: 'manager-1', email: 'manager@example.test', project: 'standup', projectRole },
    });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const request = (path, method = 'GET', body) => new Request(`https://standup.vasko.blog${path}`, {
    method,
    headers: {
      Cookie: `standup_session=${token}`,
      Origin: 'https://standup.vasko.blog',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const unauthenticated = await worker.fetch(new Request('https://standup.vasko.blog/in/api/admin/reports'), env);
  assert.equal(unauthenticated.status, 401);

  const logout = await worker.fetch(request('/in/logout', 'POST', {}), env);
  const logoutUrl = new URL(logout.headers.get('Location'));
  assert.equal(logout.status, 303);
  assert.equal(logoutUrl.origin, 'https://auth.vasko.blog');
  assert.equal(logoutUrl.pathname, '/logout');
  assert.equal(logoutUrl.searchParams.get('redirect'), 'https://standup.vasko.blog');
  assert.match(logout.headers.get('Set-Cookie'), /Path=\/in;.*Max-Age=0/);

  const created = await worker.fetch(request('/in/api/admin/news', 'POST', {
    title: 'Update', summary: 'Summary', body: 'Story', imageId: null,
  }), env);
  assert.equal(created.status, 201);
  const { post } = await created.json();
  const updated = await worker.fetch(request(`/in/api/admin/news/${post.id}`, 'PUT', {
    title: 'Edited update', summary: 'Edited summary', body: 'Edited story', imageId: null, published: false,
  }), env);
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).post.published, false);
  assert.equal((await (await worker.fetch(new Request('https://standup.vasko.blog/api/news'), env)).json()).posts.length, 0);

  const content = structuredClone(DEFAULT_SITE_CONTENT);
  content.heroTitleFirst = 'Updated headline';
  const savedContent = await worker.fetch(request('/in/api/admin/content', 'PUT', content), env);
  assert.equal(savedContent.status, 200);
  assert.equal((await (await worker.fetch(new Request('https://standup.vasko.blog/api/site-content'), env)).json()).content.heroTitleFirst, 'Updated headline');

  const reportResponse = await worker.fetch(request('/in/api/admin/reports', 'POST', {
    title: 'Internal risk', category: 'Risk', details: 'Follow up with the team',
  }), env);
  assert.equal(reportResponse.status, 201);
  const { report } = await reportResponse.json();
  assert.equal((await worker.fetch(request(`/in/api/admin/reports/${report.id}`, 'PATCH', { status: 'Resolved' }), env)).status, 200);

  const audit = await worker.fetch(request('/in/api/admin/audit'), env);
  const entries = (await audit.json()).entries;
  assert.ok(entries.some(entry => entry.action === 'news.updated' && entry.actor.email === 'manager@example.test'));
  assert.ok(entries.some(entry => entry.action === 'site.content_updated'));
  assert.ok(entries.some(entry => entry.action === 'report.status_updated'));

  projectRole = 'manager';
  const managementPage = await worker.fetch(request('/in/manage'), env);
  assert.equal(managementPage.status, 200);
  const managementHtml = await managementPage.text();
  assert.match(managementHtml, /overflow-x:auto/);
  assert.match(managementHtml, /input\[type=email\]/);
  assert.match(managementHtml, /id="publicDocumentForm"/);
  assert.match(managementHtml, /documents\.forEach\(documentRecord=>/);
  assert.doesNotMatch(managementHtml, /documents\.forEach\(document=>/);
  assert.match(managementHtml, /max-width:600px/);
  projectRole = 'member';
  assert.equal((await worker.fetch(request('/in/manage'), env)).status, 403);
  assert.equal((await worker.fetch(request('/in/api/admin/reports'), env)).status, 403);
});
