import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';

const TOKEN = 'eyJzdWIiOiJ1c2VyIn0=.c2lnbmF0dXJl';
const MAIL_LOGIN_COOKIE = 'standup_mail_login=1';

test('mail gateway authenticates project members before redirecting to ABV', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://auth.vasko.blog');
    assert.equal(parsed.pathname, '/api/verify');
    return Response.json({
      valid: true,
      user: {
        id: 'employee-1',
        email: 'employee@standup.vasko.blog',
        project: 'standup',
        projectRole: 'member',
      },
    });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const unauthenticated = await worker.fetch(new Request('https://standup.vasko.blog/mail'), {});
  assert.equal(unauthenticated.status, 302);
  assert.match(unauthenticated.headers.get('Location'), /^https:\/\/auth\.vasko\.blog\/login\?/);
  assert.match(unauthenticated.headers.get('Set-Cookie'), /standup_mail_login=1; Path=\/auth\/callback/);

  const callback = await worker.fetch(new Request('https://standup.vasko.blog/auth/callback?token=' + encodeURIComponent(TOKEN), {
    headers: { Cookie: MAIL_LOGIN_COOKIE },
  }), {});
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.get('Location'), '/mail');
  assert.match(callback.headers.get('Set-Cookie'), /standup_mail_session=.*Path=\/mail/);

  const mail = await worker.fetch(new Request('https://standup.vasko.blog/mail', {
    headers: { Cookie: `standup_mail_session=${TOKEN}` },
  }), {});
  assert.equal(mail.status, 302);
  assert.equal(mail.headers.get('Location'), 'https://mail.abv.bg/');
  assert.equal(mail.headers.get('Cache-Control'), 'no-store');
});

test('mail login intent allows project members without granting internal workspace access', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    valid: true,
    user: { id: 'employee-1', project: 'standup', projectRole: 'member' },
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const callback = await worker.fetch(new Request('https://standup.vasko.blog/auth/callback?token=' + encodeURIComponent(TOKEN), {
    headers: { Cookie: MAIL_LOGIN_COOKIE },
  }), {});
  assert.equal(callback.status, 303);
  assert.match(callback.headers.get('Set-Cookie'), /standup_mail_session=/);

  const internal = await worker.fetch(new Request('https://standup.vasko.blog/in'), {});
  assert.equal(internal.status, 302);
  assert.match(internal.headers.get('Location'), /^https:\/\/auth\.vasko\.blog\/login\?/);
});

test('mail callback does not grant mail access to members without a mail login intent', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    valid: true,
    user: { id: 'employee-1', project: 'standup', projectRole: 'member' },
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const callback = await worker.fetch(new Request('https://standup.vasko.blog/auth/callback?token=' + encodeURIComponent(TOKEN)), {});
  assert.equal(callback.status, 403);
});
