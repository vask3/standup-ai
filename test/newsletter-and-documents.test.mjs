import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';

const SESSION = 'eyJzdWIiOiJ1c2VyIn0=.c2lnbmF0dXJl';
const ACTOR = { id: 'manager-1', email: 'manager@example.test', project: 'standup', projectRole: 'owner' };

function createEnvironment() {
  const values = new Map();
  const metadata = new Map();
  return {
    values,
    KV: {
      async get(key) { return values.get(key) ?? null; },
      async getWithMetadata(key) { return { value: values.get(key) ?? null, metadata: metadata.get(key) ?? null }; },
      async put(key, value, options = {}) {
        values.set(key, value);
        if (options.metadata !== undefined) metadata.set(key, options.metadata);
      },
      async delete(key) { values.delete(key); metadata.delete(key); },
      async list({ prefix, limit = 1000 }) {
        const keys = [...values.keys()].filter(name => name.startsWith(prefix)).slice(0, limit)
          .map(name => ({ name, metadata: metadata.get(name) ?? null }));
        return { keys, list_complete: true };
      },
    },
  };
}

function adminRequest(path, method = 'GET', body, contentType = 'application/json') {
  const headers = { Cookie: `standup_session=${SESSION}`, Origin: 'https://standup.vasko.blog' };
  if (body !== undefined && contentType) headers['Content-Type'] = contentType;
  return new Request(`https://standup.vasko.blog/in/api/admin${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body }),
  });
}

function installFetchMock(t, onResend) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    if (url.origin === 'https://auth.vasko.blog') {
      return Response.json({ valid: true, user: ACTOR });
    }
    return onResend(url, options);
  };
  t.after(() => { globalThis.fetch = originalFetch; });
}

test('newsletter batches active waitlist members and supports unsubscribe', async t => {
  const env = createEnvironment();
  const batches = [];
  installFetchMock(t, async (url, options) => {
    assert.equal(url.pathname, '/emails/batch');
    const batch = JSON.parse(options.body);
    batches.push(batch);
    return Response.json({ data: batch.map(() => ({ id: 'email-id' })) });
  });
  await env.KV.put('wl:active@example.test', '2026-01-01', { metadata: { newsletterUnsubscribed: false } });
  await env.KV.put('wl:off@example.test', '2026-01-01', { metadata: { newsletterUnsubscribed: true } });
  await env.KV.put('wl:welcome:active@example.test', '2026-01-01');
  env.RESEND_API_KEY = 'test-resend-key';
  env.RESEND_FROM = 'StandUp AI <hello@vasko.blog>';

  const countResponse = await worker.fetch(adminRequest('/newsletter/recipients'), env);
  assert.equal(countResponse.status, 200);
  assert.deepEqual(await countResponse.json(), { recipients: 1, unsubscribed: 1, limit: 1000 });

  const response = await worker.fetch(adminRequest('/newsletter', 'POST', JSON.stringify({
    subject: 'An update', format: 'html', body: '<h1>Hello</h1>',
  })), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sent: 1, failed: 0, recipients: 1, unsubscribed: 1 });
  assert.equal(batches.length, 1);
  assert.equal(batches[0].length, 1);
  assert.equal(batches[0][0].to, 'active@example.test');
  assert.match(batches[0][0].html, /<h1>Hello<\/h1>/);
  assert.match(batches[0][0].headers['List-Unsubscribe-Post'], /One-Click/);

  const unsubscribeUrl = new URL(batches[0][0].headers['List-Unsubscribe'].slice(1, -1));
  const token = unsubscribeUrl.searchParams.get('token');
  const unsubscribe = await worker.fetch(new Request(unsubscribeUrl, {
    method: 'POST',
    headers: { Origin: unsubscribeUrl.origin, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }),
  }), env);
  assert.equal(unsubscribe.status, 200);
  const { metadata } = await env.KV.getWithMetadata('wl:active@example.test');
  assert.equal(metadata.newsletterUnsubscribed, true);

  const audit = await worker.fetch(adminRequest('/audit'), env);
  assert.ok((await audit.json()).entries.some(entry => entry.action === 'email.newsletter_sent'));
});

test('sponsor email uses the verified sender, fixed signature, and audit event', async t => {
  const env = createEnvironment();
  let sentMessage;
  installFetchMock(t, async (url, options) => {
    assert.equal(url.pathname, '/emails');
    sentMessage = JSON.parse(options.body);
    return Response.json({ id: 'email-id' });
  });
  env.RESEND_API_KEY = 'test-resend-key';
  env.RESEND_FROM = 'StandUp AI <hello@vasko.blog>';

  const response = await worker.fetch(adminRequest('/sponsor-email', 'POST', JSON.stringify({
    to: 'sponsor@example.test', subject: 'Partnership', format: 'text', body: 'Hello there.',
  })), env);
  assert.equal(response.status, 200);
  assert.equal(sentMessage.from, env.RESEND_FROM);
  assert.equal(sentMessage.reply_to, 'vasko@vasko.blog');
  assert.match(sentMessage.text, /Vasil Terziev\nFounder of StandupAI\nvasko@vasko.blog$/);
  assert.match(sentMessage.html, /<table role="presentation"/);
  assert.match(sentMessage.html, /background:#3B82F6/);
  assert.match(sentMessage.html, /Founder of StandupAI/);
  const audit = await worker.fetch(adminRequest('/audit'), env);
  assert.ok((await audit.json()).entries.some(entry => entry.action === 'email.sponsor_sent' && entry.summary.includes('sponsor@example.test')));
});

test('newsletter uses 100-recipient Resend batches and reports partial provider failures', async t => {
  const env = createEnvironment();
  let requests = 0;
  installFetchMock(t, async (url, options) => {
    assert.equal(url.pathname, '/emails/batch');
    const batch = JSON.parse(options.body);
    requests++;
    if (requests === 2) return new Response('provider unavailable', { status: 503 });
    return Response.json({ data: batch.map(() => ({ id: 'email-id' })) });
  });
  for (let index = 0; index < 101; index++) {
    await env.KV.put(`wl:member${index}@example.test`, '2026-01-01');
  }
  env.RESEND_API_KEY = 'test-resend-key';
  env.RESEND_FROM = 'StandUp AI <hello@vasko.blog>';

  const response = await worker.fetch(adminRequest('/newsletter', 'POST', JSON.stringify({
    subject: 'An update', format: 'text', body: 'Hello',
  })), env);
  assert.equal(response.status, 502);
  const result = await response.json();
  assert.equal(result.sent, 100);
  assert.equal(result.failed, 1);
  assert.match(result.error, /partially sent/);
  const audit = await worker.fetch(adminRequest('/audit'), env);
  assert.ok((await audit.json()).entries.some(entry => entry.action === 'email.newsletter_partial'));
});

test('PDF attachments are validated and only served for published news', async t => {
  const env = createEnvironment();
  installFetchMock(t, async () => { throw new Error('Unexpected external request'); });
  const invalid = new FormData();
  invalid.append('document', new File(['not a PDF'], 'bad.pdf', { type: 'application/pdf' }));
  const invalidResponse = await worker.fetch(adminRequest('/document', 'POST', invalid, null), env);
  assert.equal(invalidResponse.status, 400);

  const form = new FormData();
  form.append('document', new File(['%PDF-1.7\nsample'], 'guide.pdf', { type: 'application/pdf' }));
  const uploaded = await worker.fetch(adminRequest('/document', 'POST', form, null), env);
  const uploadedData = await uploaded.json();
  assert.equal(uploaded.status, 201, JSON.stringify(uploadedData));
  const document = uploadedData;

  const created = await worker.fetch(adminRequest('/news', 'POST', JSON.stringify({
    title: 'Published news', summary: 'Short summary', body: 'Full story',
    imageId: null, documents: [document.id], published: true,
  })), env);
  assert.equal(created.status, 201);
  const publicNews = await worker.fetch(new Request('https://standup.vasko.blog/api/news'), env);
  assert.equal((await publicNews.json()).posts[0].documents[0].name, 'guide.pdf');
  const download = await worker.fetch(new Request(`https://standup.vasko.blog/news-documents/${document.id}`), env);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('Content-Disposition'), /attachment/);
  assert.match(await download.text(), /^%PDF-1\.7/);

  const secondForm = new FormData();
  secondForm.append('document', new File(['%PDF-1.7\nprivate'], 'draft.pdf', { type: 'application/pdf' }));
  const draftUpload = await worker.fetch(adminRequest('/document', 'POST', secondForm, null), env);
  const draftDocument = await draftUpload.json();
  await worker.fetch(adminRequest('/news', 'POST', JSON.stringify({
    title: 'Draft news', summary: 'Private summary', body: 'Private story',
    imageId: null, documents: [draftDocument.id], published: false,
  })), env);
  const privateDownload = await worker.fetch(new Request(`https://standup.vasko.blog/news-documents/${draftDocument.id}`), env);
  assert.equal(privateDownload.status, 404);
  const privateLibraryDownload = await worker.fetch(new Request(`https://standup.vasko.blog/documents/${draftDocument.id}`), env);
  assert.equal(privateLibraryDownload.status, 404);
});

test('public documents are listed, downloadable, and removable from the library', async t => {
  const env = createEnvironment();
  installFetchMock(t, async () => { throw new Error('Unexpected external request'); });
  const page = await worker.fetch(new Request('https://standup.vasko.blog/documents'), env);
  assert.equal(page.status, 200);
  const pageHtml = await page.text();
  assert.match(pageHtml, /Documents &amp; resources/);
  assert.match(pageHtml, /<nav class="main" aria-label="Main navigation">[\s\S]*<a href="\/documents" aria-current="page">Documents<\/a>/);
  assert.match(pageHtml, /Bricolage\+Grotesque/);
  assert.match(pageHtml, /data\.documents\.forEach\(documentRecord=>/);
  assert.doesNotMatch(pageHtml, /data\.documents\.forEach\(document=>/);

  const invalid = new FormData();
  invalid.append('title', 'Invalid file');
  invalid.append('document', new File(['not a PDF'], 'bad.pdf', { type: 'application/pdf' }));
  const invalidUpload = await worker.fetch(adminRequest('/documents', 'POST', invalid, null), env);
  assert.equal(invalidUpload.status, 400);

  const form = new FormData();
  form.append('title', 'Youth rights guide');
  form.append('description', 'A practical introduction to key rights.');
  form.append('document', new File(['%PDF-1.7\npublic'], 'guide.pdf', { type: 'application/pdf' }));
  const upload = await worker.fetch(adminRequest('/documents', 'POST', form, null), env);
  assert.equal(upload.status, 201);
  const { document } = await upload.json();

  const listingResponse = await worker.fetch(new Request('https://standup.vasko.blog/api/documents'), env);
  assert.equal(listingResponse.status, 200);
  const listing = await listingResponse.json();
  assert.deepEqual(listing.documents.map(item => item.title), ['Youth rights guide']);
  assert.equal(Object.hasOwn(listing.documents[0], 'base64'), false);

  const download = await worker.fetch(new Request(`https://standup.vasko.blog/documents/${document.id}`), env);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('Content-Disposition'), /attachment/);
  assert.match(await download.text(), /^%PDF-1\.7/);

  const removed = await worker.fetch(adminRequest(`/documents/${document.id}`, 'DELETE', '{}'), env);
  assert.equal(removed.status, 200);
  assert.equal((await (await worker.fetch(new Request('https://standup.vasko.blog/api/documents'), env)).json()).documents.length, 0);
  assert.equal((await worker.fetch(new Request(`https://standup.vasko.blog/documents/${document.id}`), env)).status, 404);
  const audit = await worker.fetch(adminRequest('/audit'), env);
  assert.ok((await audit.json()).entries.some(entry => entry.action === 'document.unpublished'));
});

test('public document descriptions can be generated from PDF contents with OpenRouter', async t => {
  const env = createEnvironment();
  env.OPENROUTER_API_KEY = 'test-openrouter-key';
  env.OPENROUTER_MODEL = 'openrouter/free';
  let requestBody;
  installFetchMock(t, async (url, options) => {
    assert.equal(url.hostname, 'openrouter.ai');
    requestBody = JSON.parse(options.body);
    return Response.json({ choices: [{ message: { content: 'A practical guide to youth rights and support.' } }] });
  });

  const form = new FormData();
  form.append('title', 'Youth rights guide');
  form.append('document', new File(['%PDF-1.7\nsample'], 'guide.pdf', { type: 'application/pdf' }));
  const response = await worker.fetch(adminRequest('/documents/describe', 'POST', form, null), env);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { description: 'A practical guide to youth rights and support.' });
  assert.equal(requestBody.model, 'openrouter/free');
  assert.match(requestBody.messages[1].content[0].text, /Youth rights guide/);
  assert.equal(requestBody.messages[1].content[1].type, 'file');
  assert.match(requestBody.messages[1].content[1].file.file_data, /^data:application\/pdf;base64,/);
  assert.equal(env.values.size, 0);
});
