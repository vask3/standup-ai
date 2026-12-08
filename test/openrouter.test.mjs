import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';

test('AI article expansion uses the configured free router and returns a draft without publishing', async t => {
  const originalFetch = globalThis.fetch;
  const token = 'eyJzdWIiOiJ1c2VyIn0=.c2lnbmF0dXJl';
  const values = new Map();
  const env = {
    OPENROUTER_API_KEY: 'test-secret',
    OPENROUTER_MODEL: 'openrouter/free',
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
  let openRouterRequest;
  globalThis.fetch = async (url, options) => {
    const parsed = new URL(url);
    if (parsed.origin === 'https://auth.vasko.blog') {
      return Response.json({
        valid: true,
        user: { id: 'owner-1', email: 'owner@example.test', project: 'standup', projectRole: 'owner' },
      });
    }
    assert.equal(parsed.origin, 'https://openrouter.ai');
    assert.equal(parsed.pathname, '/api/v1/chat/completions');
    openRouterRequest = { headers: options.headers, body: JSON.parse(options.body) };
    return Response.json({ choices: [{ message: { content: 'Expanded article draft.' } }] });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const response = await worker.fetch(new Request('https://standup.vasko.blog/in/api/admin/news/expand', {
    method: 'POST',
    headers: {
      Cookie: `standup_session=${token}`,
      Origin: 'https://standup.vasko.blog',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title: 'Headline', summary: 'Short summary', body: 'Original article draft.' }),
  }), env);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { expanded: 'Expanded article draft.' });
  assert.equal(openRouterRequest.headers.Authorization, 'Bearer test-secret');
  assert.equal(openRouterRequest.body.model, 'openrouter/free');
  assert.match(openRouterRequest.body.messages[1].content, /Original article draft\./);
  assert.equal(values.size, 0);
});

test('AI expansion fails clearly when the API key is missing', async t => {
  const originalFetch = globalThis.fetch;
  const token = 'eyJzdWIiOiJ1c2VyIn0=.c2lnbmF0dXJl';
  globalThis.fetch = async () => Response.json({
    valid: true,
    user: { id: 'owner-1', email: 'owner@example.test', project: 'standup', projectRole: 'owner' },
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const response = await worker.fetch(new Request('https://standup.vasko.blog/in/api/admin/news/expand', {
    method: 'POST',
    headers: {
      Cookie: `standup_session=${token}`,
      Origin: 'https://standup.vasko.blog',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title: 'Headline', summary: '', body: 'Draft.' }),
  }), { KV: {}, OPENROUTER_API_KEY: '' });

  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /OPENROUTER_API_KEY/);
});
