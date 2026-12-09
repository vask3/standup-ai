import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';
import { handleMailApi } from '../src/mail.js';

const TOKEN = 'eyJzdWIiOiJ1c2VyIn0=.c2lnbmF0dXJl';
const MAIL_LOGIN_COOKIE = 'standup_mail_login=1';

test('mail page authenticates project members and serves a private inbox UI', async t => {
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
  assert.equal(mail.status, 200);
  assert.match(mail.headers.get('Content-Type'), /text\/html/);
  assert.equal(mail.headers.get('Cache-Control'), 'no-store');
  const html = await mail.text();
  assert.match(html, /Connect your mailbox/);
  assert.match(html, /Inbox updates every minute/);
  assert.match(html, /<input id="email" type="email" autocomplete="off" placeholder="name@standup\.vasko\.blog" required>/);
  assert.doesNotMatch(html, /employee@standup\.vasko\.blog/);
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

test('mail API rejects cross-origin requests before authenticating', async () => {
  const response = await worker.fetch(new Request('https://standup.vasko.blog/mail/api/inbox', {
    method: 'POST',
    headers: {
      Origin: 'https://attacker.example',
      'Content-Type': 'application/json',
      Cookie: `standup_mail_session=${TOKEN}`,
    },
    body: JSON.stringify({ email: 'employee@standup.vasko.blog', password: 'not-a-real-password' }),
  }), {});
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'Invalid request origin' });
});

test('mail API only allows the authenticated employee to connect their own mailbox', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    valid: true,
    user: { id: 'employee-1', email: 'employee@standup.vasko.blog', project: 'standup', projectRole: 'member' },
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const response = await worker.fetch(new Request('https://standup.vasko.blog/mail/api/inbox', {
    method: 'POST',
    headers: {
      Origin: 'https://standup.vasko.blog',
      'Content-Type': 'application/json',
      Cookie: `standup_mail_session=${TOKEN}`,
    },
    body: JSON.stringify({ email: 'other@standup.vasko.blog', password: 'not-a-real-password' }),
  }), {});
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'Use the ABV mailbox associated with your project account.' });
});

test('mail API maps the authenticated account to its project-domain ABV mailbox', async () => {
  const response = await handleMailApi(new Request('https://standup.vasko.blog/mail/api/inbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'employee@standup.vasko.blog', password: 'mailbox-password' }),
  }), { email: 'employee@abv.bg' }, {
    async openSocket() {
      throw new Error('test connection failure');
    },
  });

  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /Could not connect to ABV inbox/);
});

test('mail API rejects unsafe message IDs before opening an IMAP connection', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    valid: true,
    user: { id: 'employee-1', email: 'employee@standup.vasko.blog', project: 'standup', projectRole: 'member' },
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const response = await worker.fetch(new Request('https://standup.vasko.blog/mail/api/message', {
    method: 'POST',
    headers: {
      Origin: 'https://standup.vasko.blog',
      'Content-Type': 'application/json',
      Cookie: `standup_mail_session=${TOKEN}`,
    },
    body: JSON.stringify({
      email: 'employee@standup.vasko.blog',
      password: 'mailbox-password',
      uid: '1\r\nA0001 LOGOUT',
    }),
  }), {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Invalid message selection.' });
});

test('mail API rejects header injection before opening an SMTP connection', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    valid: true,
    user: { id: 'employee-1', email: 'employee@standup.vasko.blog', project: 'standup', projectRole: 'member' },
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const response = await worker.fetch(new Request('https://standup.vasko.blog/mail/api/send', {
    method: 'POST',
    headers: {
      Origin: 'https://standup.vasko.blog',
      'Content-Type': 'application/json',
      Cookie: `standup_mail_session=${TOKEN}`,
    },
    body: JSON.stringify({
      email: 'employee@standup.vasko.blog',
      password: 'mailbox-password',
      to: 'recipient@example.org',
      subject: 'hello\r\nBcc: attacker@example.org',
      body: 'Hello',
    }),
  }), {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Enter a valid recipient, subject, and message.' });
});

test('mail inbox falls back to POP3 when the IMAP socket cannot connect', async () => {
  const commands = [];
  const connections = [];
  const transcript = [
    '+OK ABV POP3 ready',
    '+OK user accepted',
    '+OK password accepted',
    '+OK 1 message',
    '1 200',
    '.',
    '+OK unique-id listing',
    '1 unique-id-1',
    '.',
    '+OK message follows',
    'From: sender@example.org',
    'Subject: Hello',
    'Date: Tue, 08 Dec 2026 10:00:00 +0000',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    'New update',
    '.',
    '+OK goodbye',
    '',
  ].join('\r\n');
  const socket = {
    readable: new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(transcript));
        controller.close();
      },
    }),
    writable: new WritableStream({
      write(chunk) { commands.push(new TextDecoder().decode(chunk)); },
    }),
    close: async () => {},
  };
  const response = await handleMailApi(new Request('https://standup.vasko.blog/mail/api/inbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'employee@standup.vasko.blog', password: 'mailbox-password' }),
  }), { email: 'employee@standup.vasko.blog' }, {
    async openSocket(hostname, port) {
      connections.push([hostname, port]);
      if (hostname === 'imap.abv.bg') throw new Error('connection refused');
      return socket;
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(connections, [['imap.abv.bg', 993], ['pop3.abv.bg', 995]]);
  assert.deepEqual(await response.json(), {
    messages: [{
      uid: 'pop3:dW5pcXVlLWlkLTE',
      from: 'sender@example.org',
      subject: 'Hello',
      date: 'Tue, 08 Dec 2026 10:00:00 +0000',
      preview: 'New update',
    }],
  });
  assert.ok(commands.some(command => command.startsWith('TOP 1 12')));
  assert.ok(!commands.some(command => command.startsWith('DELE ')));
});
