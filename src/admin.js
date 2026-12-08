import { DEFAULT_SITE_CONTENT } from './site-content.js';
import { describeDocument, expandArticle } from './openrouter.js';

const MAX_IMAGE_BYTES = 1024 * 1024;
const MAX_UPLOAD_BYTES = MAX_IMAGE_BYTES + 16 * 1024;
const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
const MAX_DOCUMENT_UPLOAD_BYTES = MAX_DOCUMENT_BYTES + 64 * 1024;
const MAX_DOCUMENTS_PER_ARTICLE = 5;
const MAX_ARTICLES = 24;
const RESEND_BATCH_SIZE = 100;
const MAX_NEWSLETTER_RECIPIENTS = 1000;
const MAIL_BODY_LIMIT = 30000;
const SPONSOR_SIGNATURE_TEXT = 'Vasil Terziev\nFounder of StandupAI\nvasko@vasko.blog';
const SPONSOR_SIGNATURE_HTML = '<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;border-collapse:collapse;font-family:Arial,sans-serif"><tr><td style="padding:14px 16px;background:#3B82F6;color:#F8FAFC;font-size:20px;font-weight:bold;vertical-align:middle">S</td><td style="padding:12px 16px;background:#131A2A;color:#F8FAFC;border-left:3px solid #A3E635"><strong style="font-size:15px">Vasil Terziev</strong><br><span style="font-size:13px;color:#CBD5E1">Founder of StandupAI</span><br><a href="mailto:vasko@vasko.blog" style="font-size:13px;color:#A3E635;text-decoration:none">vasko@vasko.blog</a></td></tr></table>';

export const ADMIN_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta name="theme-color" content="#F6F5F0">
  <title>News editor — StandUp AI</title>
  <style>
    :root{color-scheme:light;--paper:#f6f5f0;--ink:#1d2b24;--muted:#657168;--line:#dce1d8;--green:#2c5140;--accent:#c2573e;--white:#fffefa}
    *{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
    a{color:inherit}button,input,textarea{font:inherit}button{cursor:pointer}.shell{max-width:980px;margin:0 auto;padding:32px 24px 80px}
    header{display:flex;align-items:center;justify-content:space-between;padding-bottom:24px;border-bottom:1px solid var(--line)}
    .brand{font-weight:750;text-decoration:none;letter-spacing:-.04em}.brand em{color:var(--accent);font-family:Georgia,serif}
    .top-actions{display:flex;gap:12px;align-items:center}.top-actions a{font-size:14px;color:var(--muted)}
    h1{margin:40px 0 4px;font-size:clamp(34px,6vw,52px);line-height:1.04;letter-spacing:-.055em}
    .intro{margin:0 0 28px;color:var(--muted)}
    .panel{padding:28px;background:var(--white);border:1px solid var(--line);border-radius:16px;box-shadow:0 14px 40px rgba(29,43,36,.05)}
    .login{max-width:460px;margin:12vh auto 0}.login h1{margin-top:0;font-size:36px}
    label{display:block;margin:18px 0 7px;font-size:13px;font-weight:700}
    input[type=password],input[type=text],textarea{width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:9px;background:#fff;color:var(--ink)}
    input:focus,textarea:focus{outline:3px solid rgba(44,81,64,.13);border-color:var(--green)}
    textarea{min-height:180px;resize:vertical}
    .help{margin:6px 0;color:var(--muted);font-size:12px}
    .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border:1px solid var(--green);border-radius:8px;background:var(--green);color:white;font-weight:700}
    .btn.secondary{border-color:var(--line);background:var(--white);color:var(--ink)}.btn.danger{border-color:#e4c9c1;background:#fff8f5;color:#a23f32}
    .actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}.message{min-height:24px;margin:14px 0 0;color:var(--muted);font-size:14px}.message.error{color:#a23f32}.message.success{color:#286448}
    .editor-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(250px,.85fr);gap:22px;align-items:start}
    .preview{width:100%;max-height:250px;object-fit:cover;border:1px solid var(--line);border-radius:10px;background:var(--paper-2)}
    .preview[hidden]{display:none}.posts{display:grid;gap:12px;margin-top:24px}.post{display:grid;grid-template-columns:84px 1fr auto;gap:16px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:11px;background:var(--white)}
    .post img,.post-placeholder{width:84px;height:68px;object-fit:cover;border-radius:7px;background:var(--paper-2)}.post-title{font-weight:700}.post-meta{color:var(--muted);font-size:12px}
    .hidden{display:none!important}.file{display:block;width:100%;padding:12px;border:1px dashed #b9c5ba;border-radius:9px;background:#f8f8f4}
    @media(max-width:720px){.shell{padding:20px 16px 56px}.editor-layout{grid-template-columns:1fr}.panel{padding:20px}.post{grid-template-columns:64px 1fr;gap:12px}.post img{width:64px;height:58px}.post .btn{grid-column:2;justify-self:start}}
  </style>
</head>
<body>
  <main class="shell">
    <header>
      <a class="brand" href="/">StandUp <em>AI</em> <span style="font-weight:500;color:#657168">/ News</span></a>
      <div class="top-actions"><a href="/">View site</a><button id="logout" class="btn secondary hidden" type="button">Sign out</button></div>
    </header>
    <section id="loginView" class="panel login">
      <p class="help" style="letter-spacing:.14em;text-transform:uppercase">Private area</p>
      <h1>News editor</h1>
      <p class="intro">Sign in to publish updates for the StandUp AI community.</p>
      <form id="loginForm">
        <label for="password">Admin password</label>
        <input id="password" type="password" autocomplete="current-password" required>
        <div class="actions"><button id="loginButton" class="btn" type="submit">Sign in</button></div>
        <p id="loginMessage" class="message" aria-live="polite"></p>
      </form>
    </section>
    <section id="editorView" class="hidden">
      <h1>Publish an update</h1>
      <p class="intro">Share a clear, useful update with young people and the people supporting them.</p>
      <div class="editor-layout">
        <form id="articleForm" class="panel">
          <label for="title">Headline</label><input id="title" type="text" maxlength="120" required placeholder="A clear, specific headline">
          <label for="summary">Short introduction</label><input id="summary" type="text" maxlength="240" required placeholder="What should readers know first?">
          <label for="body">Story</label><textarea id="body" maxlength="10000" required placeholder="Write the update. Separate paragraphs with a blank line."></textarea>
          <p class="help">Up to 10,000 characters. Paragraph breaks are kept.</p>
          <label for="image">Cover image (optional)</label><input id="image" class="file" type="file" accept="image/jpeg,image/png,image/webp">
          <p class="help">JPG, PNG or WebP. Images are resized in your browser and limited to 1 MB.</p>
          <img id="imagePreview" class="preview" alt="Selected image preview" hidden>
          <div class="actions"><button id="publishButton" class="btn" type="submit">Publish update</button><button id="clearButton" class="btn secondary" type="reset">Clear form</button></div>
          <p id="editorMessage" class="message" aria-live="polite"></p>
        </form>
        <aside class="panel">
          <h2 style="margin:0;font-size:21px">Published updates</h2>
          <p class="help">Newest updates appear first on the homepage.</p>
          <div id="posts" class="posts" aria-live="polite"></div>
        </aside>
      </div>
    </section>
  </main>
  <script>
    (() => {
      const loginView=document.getElementById('loginView'), editorView=document.getElementById('editorView');
      const loginForm=document.getElementById('loginForm'), articleForm=document.getElementById('articleForm');
      const loginMessage=document.getElementById('loginMessage'), editorMessage=document.getElementById('editorMessage');
      const imageInput=document.getElementById('image'), preview=document.getElementById('imagePreview');
      const logout=document.getElementById('logout');
      let selectedImage=null;
      let previewUrl=null;

      function showEditor(){loginView.classList.add('hidden');editorView.classList.remove('hidden');logout.classList.remove('hidden');loadPosts();}
      async function api(path,options={}) {
        const response=await fetch(path,{...options,headers:{...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(options.headers||{})}});
        const data=response.status===204?{}:await response.json().catch(()=>({error:'Unexpected server response'}));
        if(!response.ok) throw new Error(data.error||'Request failed. Please try again.');
        return data;
      }

      loginForm.addEventListener('submit',async event=>{
        event.preventDefault();const button=document.getElementById('loginButton');button.disabled=true;loginMessage.className='message';loginMessage.textContent='Signing in…';
        try{await api('/api/admin/login',{method:'POST',body:JSON.stringify({password:document.getElementById('password').value})});loginForm.reset();showEditor();}
        catch(error){loginMessage.className='message error';loginMessage.textContent=error.message;}
        finally{button.disabled=false;}
      });
      logout.addEventListener('click',async()=>{try{await api('/api/admin/logout',{method:'POST',body:'{}'});}finally{location.reload();}});
      imageInput.addEventListener('change',async()=>{
        if(previewUrl)URL.revokeObjectURL(previewUrl);
        previewUrl=null;
        selectedImage=null;preview.hidden=true;preview.removeAttribute('src');
        const file=imageInput.files[0];if(!file)return;
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)){editorMessage.className='message error';editorMessage.textContent='Choose a JPG, PNG or WebP image.';imageInput.value='';return;}
        try{
          const bitmap=await createImageBitmap(file);const scale=Math.min(1,1600/bitmap.width,1200/bitmap.height);
          const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
          canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
          const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not process image.')),'image/webp',.82));
          if(blob.size>1024*1024)throw new Error('Image is still over 1 MB. Choose a smaller image.');
          selectedImage=blob;previewUrl=URL.createObjectURL(blob);preview.src=previewUrl;preview.hidden=false;editorMessage.className='message';editorMessage.textContent='';
        }catch(error){editorMessage.className='message error';editorMessage.textContent=error.message;imageInput.value='';}
      });
      document.getElementById('clearButton').addEventListener('click',()=>{selectedImage=null;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;preview.hidden=true;preview.removeAttribute('src');editorMessage.textContent='';});
      articleForm.addEventListener('submit',async event=>{
        event.preventDefault();const button=document.getElementById('publishButton');button.disabled=true;editorMessage.className='message';editorMessage.textContent='Publishing…';
        try{
          let imageId=null;
          if(selectedImage){const form=new FormData();form.append('image',selectedImage,'cover.webp');const uploaded=await api('/api/admin/image',{method:'POST',body:form});imageId=uploaded.id;}
          await api('/api/admin/news',{method:'POST',body:JSON.stringify({title:document.getElementById('title').value,summary:document.getElementById('summary').value,body:document.getElementById('body').value,imageId})});
          articleForm.reset();selectedImage=null;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;preview.hidden=true;preview.removeAttribute('src');editorMessage.className='message success';editorMessage.textContent='Update published.';loadPosts();
        }catch(error){editorMessage.className='message error';editorMessage.textContent=error.message;}
        finally{button.disabled=false;}
      });
      async function loadPosts(){
        const container=document.getElementById('posts');container.replaceChildren();
        try{
          const {posts}=await api('/api/admin/news');
          if(!posts.length){container.textContent='No updates yet.';return;}
          posts.forEach(post=>{
            const row=document.createElement('article');row.className='post';
            const image=document.createElement('img');image.alt='';if(post.imageId)image.src='/news-media/'+encodeURIComponent(post.imageId);else image.className='post-placeholder';
            const details=document.createElement('div');const title=document.createElement('div');title.className='post-title';title.textContent=post.title;
            const date=document.createElement('div');date.className='post-meta';date.textContent=new Date(post.createdAt).toLocaleDateString();
            details.append(title,date);const remove=document.createElement('button');remove.type='button';remove.className='btn danger';remove.textContent='Delete';
            remove.addEventListener('click',async()=>{if(!confirm('Delete this update?'))return;remove.disabled=true;try{await api('/api/admin/news/'+encodeURIComponent(post.id),{method:'DELETE',body:'{}'});loadPosts();}catch(error){remove.disabled=false;editorMessage.className='message error';editorMessage.textContent=error.message;}});
            row.append(image,details,remove);container.append(row);
          });
        }catch(error){container.textContent=error.message;}
      }
      api('/api/admin/session').then(showEditor).catch(()=>{});
    })();
  </script>
</body>
</html>`;

export async function handleAdminRequest(request, env, actor) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/in(?=\/api\/admin\/)/, '');
  const method = request.method;

  if (!path.startsWith('/api/admin/')) return json({ error: 'Not found' }, 404);

  if (path === '/api/admin/news' && method === 'GET') {
    return json({ posts: await listNews(env, true) });
  }
  if (path === '/api/admin/news' && method === 'POST') return createNews(request, env, actor);
  if (path === '/api/admin/news/expand' && method === 'POST') return expandNews(request, env);
  if (path === '/api/admin/image' && method === 'POST') return uploadImage(request, env, actor);
  if (path === '/api/admin/document' && method === 'POST') return uploadDocument(request, env, actor);
  if (path === '/api/admin/documents' && method === 'GET') return json({ documents: await listPublicDocuments(env) });
  if (path === '/api/admin/documents' && method === 'POST') return createPublicDocument(request, env, actor);
  if (path === '/api/admin/documents/describe' && method === 'POST') return describePublicDocument(request, env);
  if (path === '/api/admin/newsletter/recipients' && method === 'GET') return getNewsletterRecipientCount(env);
  if (path === '/api/admin/newsletter' && method === 'POST') return sendNewsletter(request, env, actor);
  if (path === '/api/admin/sponsor-email' && method === 'POST') return sendSponsorEmail(request, env, actor);

  if (path === '/api/admin/content' && method === 'GET') {
    return json({ content: await readContent(env) });
  }
  if (path === '/api/admin/content' && method === 'PUT') return updateContent(request, env, actor);

  if (path === '/api/admin/reports' && method === 'GET') {
    return json({ reports: await listReports(env) });
  }
  if (path === '/api/admin/reports' && method === 'POST') return createReport(request, env, actor);

  if (path === '/api/admin/audit' && method === 'GET') {
    return json({ entries: await listAudit(env) });
  }
  if (path === '/api/admin/audit.csv' && method === 'GET') {
    return auditCsv(env);
  }

  const deleteMatch = path.match(/^\/api\/admin\/news\/([a-f0-9-]+)$/);
  if (deleteMatch && method === 'PUT') return updateNews(deleteMatch[1], request, env, actor);
  if (deleteMatch && method === 'DELETE') return deleteNews(deleteMatch[1], env, actor);

  const reportMatch = path.match(/^\/api\/admin\/reports\/([a-f0-9-]+)$/);
  if (reportMatch && method === 'PATCH') return updateReport(reportMatch[1], request, env, actor);
  const publicDocumentMatch = path.match(/^\/api\/admin\/documents\/([a-f0-9-]+)$/);
  if (publicDocumentMatch && method === 'DELETE') return deletePublicDocument(publicDocumentMatch[1], env, actor);
  return json({ error: 'Not found' }, 404);
}

export async function handleNewsletterUnsubscribe(request, env) {
  const url = new URL(request.url);
  if (!env.RESEND_API_KEY) return new Response('Email service is temporarily unavailable.', { status: 503 });
  let token = url.searchParams.get('token') || '';
  if (request.method === 'POST') {
    if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) {
      return new Response('Invalid unsubscribe request.', { status: 403 });
    }
    const form = await request.formData().catch(() => null);
    token = typeof form?.get('token') === 'string' ? form.get('token') : token;
  } else if (request.method !== 'GET') {
    return new Response('Method not allowed.', { status: 405, headers: { Allow: 'GET, POST' } });
  }
  const email = await decryptUnsubscribeToken(token, env.RESEND_API_KEY);
  if (!email) return new Response('This unsubscribe link is invalid or expired.', { status: 400 });
  if (request.method === 'GET') {
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Unsubscribe — StandUp AI</title><body style="font:16px/1.6 system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:24px;color:#1d2b24"><h1>Unsubscribe from StandUp AI updates</h1><p>Confirm to stop receiving newsletter emails. This does not remove your waitlist signup.</p><form method="post"><input type="hidden" name="token" value="${escapeHtml(token)}"><button style="padding:10px 16px;background:#2c5140;color:white;border:0;border-radius:6px;font:inherit;cursor:pointer">Unsubscribe</button></form></body></html>`, {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" },
    });
  }

  const key = `wl:${email}`;
  const { value, metadata } = await env.KV.getWithMetadata(key);
  if (value) {
    await env.KV.put(key, value, { metadata: { ...metadata, newsletterUnsubscribed: true } });
  }
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><title>Unsubscribed — StandUp AI</title><body style="font:16px/1.6 system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:24px;color:#1d2b24"><h1>You are unsubscribed</h1><p>You will no longer receive StandUp AI newsletter emails.</p></body></html>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'" },
  });
}

async function encryptUnsubscribeToken(email, secret) {
  const keyMaterial = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  const key = await crypto.subtle.importKey('raw', keyMaterial, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(email)));
  const tokenBytes = new Uint8Array(iv.length + ciphertext.length);
  tokenBytes.set(iv);
  tokenBytes.set(ciphertext, iv.length);
  return encodeBase64Url(tokenBytes);
}

async function decryptUnsubscribeToken(token, secret) {
  try {
    if (!/^[A-Za-z0-9_-]{40,200}$/.test(token)) return null;
    const bytes = decodeBase64Url(token);
    const keyMaterial = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    const key = await crypto.subtle.importKey('raw', keyMaterial, 'AES-GCM', false, ['decrypt']);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
    const email = new TextDecoder().decode(plaintext);
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch {
    return null;
  }
}

async function sendNewsletter(request, env, actor) {
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  const subject = typeof payload?.subject === 'string' ? payload.subject.trim() : '';
  const body = typeof payload?.body === 'string' ? payload.body.trim() : '';
  const format = payload?.format;
  if (!subject || subject.length > 180 || /[\r\n]/.test(subject) || !body || body.length > MAIL_BODY_LIMIT || !['text', 'html'].includes(format)) {
    return json({ error: 'Add a subject and message within the limits, and choose plain text or HTML.' }, 400);
  }

  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return json({ error: 'The verified email sender is not configured.' }, 503);

  const { recipients, unsubscribed } = await listWaitlistRecipients(env);
  if (recipients.length > MAX_NEWSLETTER_RECIPIENTS) {
    return json({ error: `There are ${recipients.length} subscribed addresses. The single-send limit is ${MAX_NEWSLETTER_RECIPIENTS}; no emails were sent.` }, 413);
  }
  if (!recipients.length) return json({ error: 'There are no subscribed waitlist addresses to send to.' }, 400);

  let sent = 0;
  let failed = 0;
  const origin = new URL(request.url).origin;
  for (let offset = 0; offset < recipients.length; offset += RESEND_BATCH_SIZE) {
    const batch = recipients.slice(offset, offset + RESEND_BATCH_SIZE);
    const emails = await Promise.all(batch.map(async to => {
      const unsubscribeUrl = `${origin}/newsletter/unsubscribe?token=${encodeURIComponent(await encryptUnsubscribeToken(to, env.RESEND_API_KEY))}`;
      const text = format === 'text' ? body : stripHtml(body);
      const footerText = `\n\n---\nYou received this because you joined the StandUp AI waitlist.\nUnsubscribe: ${unsubscribeUrl}`;
      const htmlBody = format === 'html' ? body : `<p>${escapeHtml(body).replace(/\r?\n/g, '<br>')}</p>`;
      return {
        from: env.RESEND_FROM,
        to,
        subject,
        text: text + footerText,
        html: `${htmlBody}<hr><p style="font:13px/1.5 Arial,sans-serif;color:#657168">You received this because you joined the StandUp AI waitlist.<br><a href="${unsubscribeUrl}">Unsubscribe</a></p>`,
        headers: {
          'List-Unsubscribe': `<${unsubscribeUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      };
    }));
    const result = await postResendBatch(emails, env.RESEND_API_KEY);
    if (result.ok) sent += batch.length;
    else failed += batch.length;
  }
  await writeAudit(env, actor, failed ? 'email.newsletter_partial' : 'email.newsletter_sent',
    `Newsletter "${subject}" accepted for ${sent} of ${recipients.length} subscribed waitlist addresses; ${failed} failed, ${unsubscribed} unsubscribed skipped.`);
  if (failed) return json({ error: `Newsletter partially sent: ${sent} accepted, ${failed} failed. Check the change log.`, sent, failed, recipients: recipients.length }, 502);
  return json({ sent, failed, recipients: recipients.length, unsubscribed });
}

async function getNewsletterRecipientCount(env) {
  const { recipients, unsubscribed } = await listWaitlistRecipients(env);
  return json({ recipients: recipients.length, unsubscribed, limit: MAX_NEWSLETTER_RECIPIENTS });
}

async function sendSponsorEmail(request, env, actor) {
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  const to = typeof payload?.to === 'string' ? payload.to.trim().toLowerCase() : '';
  const subject = typeof payload?.subject === 'string' ? payload.subject.trim() : '';
  const body = typeof payload?.body === 'string' ? payload.body.trim() : '';
  const format = payload?.format;
  if (!isEmailAddress(to) || !subject || subject.length > 180 || /[\r\n]/.test(subject) || !body || body.length > MAIL_BODY_LIMIT || !['text', 'html'].includes(format)) {
    return json({ error: 'Add a valid recipient, subject and message within the limits.' }, 400);
  }
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return json({ error: 'The verified email sender is not configured.' }, 503);
  const text = format === 'text' ? body : stripHtml(body);
  const htmlBody = format === 'html' ? body : `<p>${escapeHtml(body).replace(/\r?\n/g, '<br>')}</p>`;
  const response = await postResendEmail({
    from: env.RESEND_FROM,
    to,
    subject,
    reply_to: 'vasko@vasko.blog',
    text: `${text}\n\n${SPONSOR_SIGNATURE_TEXT}`,
    html: `${htmlBody}${SPONSOR_SIGNATURE_HTML}`,
  }, env.RESEND_API_KEY);
  await writeAudit(env, actor, response.ok ? 'email.sponsor_sent' : 'email.sponsor_failed',
    `Sponsor email "${subject}" to ${to}: ${response.ok ? 'accepted by Resend' : `failed with HTTP ${response.status}`}.`);
  if (!response.ok) return json({ error: `Email could not be sent (provider HTTP ${response.status}).` }, 502);
  return json({ sent: true });
}

async function listWaitlistRecipients(env) {
  const recipients = [];
  let unsubscribed = 0;
  let cursor;
  do {
    const page = await env.KV.list({ prefix: 'wl:', cursor, limit: 1000 });
    for (const key of page.keys) {
      if (key.name.startsWith('wl:welcome:')) continue;
      const email = key.name.slice(3).toLowerCase();
      if (!isEmailAddress(email)) continue;
      if (key.metadata?.newsletterUnsubscribed === true) {
        unsubscribed++;
        continue;
      }
      recipients.push(email);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && recipients.length <= MAX_NEWSLETTER_RECIPIENTS);
  return { recipients, unsubscribed };
}

function isEmailAddress(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function postResendBatch(emails, apiKey) {
  try {
    const response = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'User-Agent': 'standup-ai-worker' },
      body: JSON.stringify(emails),
    });
    if (!response.ok) {
      const details = (await response.text()).slice(0, 300);
      console.error('Resend newsletter batch failed:', response.status, details);
      return { ok: false, status: response.status };
    }
    return { ok: true, status: response.status };
  } catch (error) {
    console.error('Resend newsletter batch request failed:', error);
    return { ok: false, status: 0 };
  }
}

async function postResendEmail(email, apiKey) {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'User-Agent': 'standup-ai-worker' },
      body: JSON.stringify(email),
    });
    if (!response.ok) {
      const details = (await response.text()).slice(0, 300);
      console.error('Resend sponsor email failed:', response.status, details);
    }
    return { ok: response.ok, status: response.status };
  } catch (error) {
    console.error('Resend sponsor email request failed:', error);
    return { ok: false, status: 0 };
  }
}

function stripHtml(value) {
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'").replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

async function expandNews(request, env) {
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
  const summary = typeof payload?.summary === 'string' ? payload.summary.trim() : '';
  const body = typeof payload?.body === 'string' ? payload.body.trim() : '';
  if (!title || title.length > 120 || summary.length > 240 || !body || body.length > 10000) {
    return json({ error: 'Add a headline and article draft within the character limits before using AI.' }, 400);
  }
  const result = await expandArticle({ title, summary, body }, env);
  if (result.error) {
    const status = result.error.includes('not configured') ? 503 : result.error.includes('usage limit') ? 429 : 502;
    return json({ error: result.error }, status);
  }
  return json({ expanded: result.expanded });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
}

async function readContent(env) {
  const stored = await env.KV.get('site:content');
  if (!stored) return structuredClone(DEFAULT_SITE_CONTENT);
  return JSON.parse(stored);
}

async function updateContent(request, env, actor) {
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  const roadmap = payload?.roadmap;
  if (
    typeof payload?.heroTitleFirst !== 'string' || !payload.heroTitleFirst.trim() || payload.heroTitleFirst.length > 80 ||
    typeof payload?.heroTitleSecond !== 'string' || !payload.heroTitleSecond.trim() || payload.heroTitleSecond.length > 80 ||
    typeof payload?.heroLead !== 'string' || !payload.heroLead.trim() || payload.heroLead.length > 700 ||
    typeof payload?.missionTitle !== 'string' || !payload.missionTitle.trim() || payload.missionTitle.length > 300 ||
    !Array.isArray(payload?.missionRows) || payload.missionRows.length !== DEFAULT_SITE_CONTENT.missionRows.length ||
    typeof payload?.roadmapIntro !== 'string' || !payload.roadmapIntro.trim() || payload.roadmapIntro.length > 500 ||
    typeof payload?.contributeTitle !== 'string' || !payload.contributeTitle.trim() || payload.contributeTitle.length > 200 ||
    typeof payload?.contributeBody !== 'string' || !payload.contributeBody.trim() || payload.contributeBody.length > 600 ||
    !Array.isArray(roadmap) || roadmap.length !== DEFAULT_SITE_CONTENT.roadmap.length
  ) {
    return json({ error: 'Complete all homepage fields within the character limits.' }, 400);
  }
  const missionRows = [];
  for (const [index, item] of payload.missionRows.entries()) {
    if (
      typeof item?.title !== 'string' || !item.title.trim() || item.title.length > 100 ||
      typeof item?.body !== 'string' || !item.body.trim() || item.body.length > 500
    ) {
      return json({ error: `Complete purpose statement ${index + 1} within the character limits.` }, 400);
    }
    missionRows.push({ title: item.title.trim(), body: item.body.trim() });
  }
  const cleanRoadmap = [];
  for (const [index, item] of roadmap.entries()) {
    if (
      typeof item?.phase !== 'string' || !item.phase.trim() || item.phase.length > 100 ||
      typeof item?.milestone !== 'string' || !item.milestone.trim() || item.milestone.length > 400 ||
      !['Planned', 'In Progress', 'Complete'].includes(item?.status)
    ) {
      return json({ error: `Complete roadmap quarter ${index + 1} with valid text and status.` }, 400);
    }
    cleanRoadmap.push({ phase: item.phase.trim(), milestone: item.milestone.trim(), status: item.status });
  }
  const content = {
    heroTitleFirst: payload.heroTitleFirst.trim(),
    heroTitleSecond: payload.heroTitleSecond.trim(),
    heroLead: payload.heroLead.trim(),
    missionTitle: payload.missionTitle.trim(),
    missionRows,
    roadmapIntro: payload.roadmapIntro.trim(),
    roadmap: cleanRoadmap,
    contributeTitle: payload.contributeTitle.trim(),
    contributeBody: payload.contributeBody.trim(),
  };
  const previous = await readContent(env);
  const changedFields = Object.keys(content).filter(key => JSON.stringify(previous[key]) !== JSON.stringify(content[key]));
  await env.KV.put('site:content', JSON.stringify(content));
  await writeAudit(env, actor, 'site.content_updated', `Changed homepage fields: ${changedFields.join(', ') || 'no content changes'}`);
  return json({ content });
}

async function createReport(request, env, actor) {
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
  const details = typeof payload?.details === 'string' ? payload.details.trim() : '';
  const category = payload?.category;
  if (!title || title.length > 120 || !details || details.length > 4000) {
    return json({ error: 'Add a report title and details within the character limits.' }, 400);
  }
  if (!['Incident', 'Risk', 'Content correction', 'Operational issue', 'Other'].includes(category)) {
    return json({ error: 'Choose a valid report category.' }, 400);
  }
  const report = {
    id: crypto.randomUUID(),
    title,
    category,
    details,
    status: 'Open',
    createdAt: new Date().toISOString(),
    createdBy: actorSummary(actor),
    updatedAt: new Date().toISOString(),
    updatedBy: actorSummary(actor),
  };
  await env.KV.put(`admin:report:${report.id}`, JSON.stringify(report));
  await writeAudit(env, actor, 'report.created', `Created internal report: ${title}`);
  return json({ report }, 201);
}

async function listReports(env) {
  return listRecords(env, 'admin:report:');
}

async function updateReport(id, request, env, actor) {
  const key = `admin:report:${id}`;
  const stored = await env.KV.get(key);
  if (!stored) return json({ error: 'Report not found' }, 404);
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  if (!['Open', 'In progress', 'Resolved'].includes(payload?.status)) {
    return json({ error: 'Choose a valid report status.' }, 400);
  }
  const existing = JSON.parse(stored);
  const report = {
    ...existing,
    status: payload.status,
    updatedAt: new Date().toISOString(),
    updatedBy: actorSummary(actor),
  };
  await env.KV.put(key, JSON.stringify(report));
  await writeAudit(env, actor, 'report.status_updated', `Changed report "${report.title}" status from ${existing.status} to ${report.status}`);
  return json({ report });
}

async function listAudit(env) {
  return (await listRecords(env, 'admin:audit:')).slice(0, 200);
}

async function auditCsv(env) {
  const entries = await listRecords(env, 'admin:audit:');
  const rows = [
    ['Timestamp', 'Actor email', 'Actor ID', 'Role', 'Action', 'Summary'],
    ...entries.map(entry => [
      entry.createdAt,
      entry.actor.email,
      entry.actor.id,
      entry.actor.projectRole,
      entry.action,
      entry.summary,
    ]),
  ];
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="standup-change-log.csv"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function listRecords(env, prefix) {
  const records = [];
  let cursor;
  do {
    const page = await env.KV.list({ prefix, cursor, limit: 1000 });
    const values = await Promise.all(page.keys.map(key => env.KV.get(key.name)));
    for (const value of values) {
      if (value) records.push(JSON.parse(value));
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function writeAudit(env, actor, action, summary) {
  const entry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    actor: actorSummary(actor),
    action,
    summary,
  };
  await env.KV.put(`admin:audit:${entry.createdAt}:${entry.id}`, JSON.stringify(entry));
}

function actorSummary(actor) {
  return {
    id: typeof actor?.id === 'string' ? actor.id.slice(0, 160) : '',
    email: typeof actor?.email === 'string' ? actor.email.slice(0, 254) : '',
    projectRole: actor?.projectRole,
  };
}

function csvCell(value) {
  const text = String(value ?? '');
  const safeText = /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export async function handlePublicNews(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/api/news' && request.method === 'GET') {
    const posts = (await listNews(env, false)).filter(post => post.published).slice(0, MAX_ARTICLES);
    return json({ posts }, 200, { 'Cache-Control': 'public, max-age=60' });
  }
  const imageMatch = url.pathname.match(/^\/news-media\/([a-f0-9-]+)$/);
  if (imageMatch && request.method === 'GET') {
    const stored = await env.KV.get(`news:image:${imageMatch[1]}`);
    if (!stored) return new Response('Not found', { status: 404 });
    const image = JSON.parse(stored);
    return new Response(decodeBase64(image.base64), {
      headers: {
        'Content-Type': image.contentType,
        'Cache-Control': 'public, max-age=86400, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
  const documentMatch = url.pathname.match(/^\/news-documents\/([a-f0-9-]+)$/);
  if (documentMatch && request.method === 'GET') {
    return servePublicDocument(documentMatch[1], env);
  }
  return json({ error: 'Not found' }, 404);
}

export async function handlePublicDocuments(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/api/documents' && request.method === 'GET') {
    return json({ documents: await listPublicDocuments(env) }, 200, { 'Cache-Control': 'public, max-age=60' });
  }
  const documentMatch = url.pathname.match(/^\/documents\/([a-f0-9-]+)$/);
  if (documentMatch && request.method === 'GET') return servePublicDocument(documentMatch[1], env);
  return json({ error: 'Not found' }, 404);
}

async function servePublicDocument(id, env) {
  const stored = await env.KV.get(`news:document:${id}`);
  if (!stored) return new Response('Not found', { status: 404 });
  const listedPublicly = await env.KV.get(`documents:public:${id}`);
  if (!listedPublicly) {
    const publishedPosts = await listNews(env, false);
    const attachedToPublishedNews = publishedPosts.some(post => (post.documents || []).some(document => document.id === id));
    if (!attachedToPublishedNews) return new Response('Not found', { status: 404 });
  }
  const document = JSON.parse(stored);
  const fallbackName = document.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return new Response(decodeBase64(document.base64), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(document.name)}`,
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function createNews(request, env, actor) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
  const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
  const summary = typeof payload?.summary === 'string' ? payload.summary.trim() : '';
  const body = typeof payload?.body === 'string' ? payload.body.trim() : '';
  const imageId = payload?.imageId === null ? null : payload?.imageId;
  if (!title || title.length > 120 || !summary || summary.length > 240 || !body || body.length > 10000) {
    return json({ error: 'Add a headline, short introduction and story within the character limits.' }, 400);
  }
  if (imageId !== null && (typeof imageId !== 'string' || !/^[a-f0-9-]{36}$/.test(imageId))) {
    return json({ error: 'Invalid cover image.' }, 400);
  }
  if (imageId && !(await env.KV.get(`news:image:${imageId}`))) {
    return json({ error: 'Upload the cover image again before publishing.' }, 400);
  }
  const documents = await validateDocuments(payload?.documents, env);
  if (documents instanceof Response) return documents;
  const post = {
    id: crypto.randomUUID(),
    title,
    summary,
    body,
    imageId,
    documents,
    createdAt: new Date().toISOString(),
    published: payload?.published !== false,
  };
  await env.KV.put(`news:post:${post.id}`, JSON.stringify(post));
  await writeAudit(env, actor, 'news.created', `Created news: ${title}`);
  return json({ post }, 201);
}

async function validateNews(payload, env) {
  const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
  const summary = typeof payload?.summary === 'string' ? payload.summary.trim() : '';
  const body = typeof payload?.body === 'string' ? payload.body.trim() : '';
  const imageId = payload?.imageId === null || payload?.imageId === undefined ? null : payload.imageId;
  if (!title || title.length > 120 || !summary || summary.length > 240 || !body || body.length > 10000) {
    return json({ error: 'Add a headline, short introduction and story within the character limits.' }, 400);
  }
  if (imageId !== null && (typeof imageId !== 'string' || !/^[a-f0-9-]{36}$/.test(imageId))) {
    return json({ error: 'Invalid cover image.' }, 400);
  }
  if (imageId && !(await env.KV.get(`news:image:${imageId}`))) {
    return json({ error: 'Upload the cover image again before publishing.' }, 400);
  }
  const documents = await validateDocuments(payload?.documents, env);
  if (documents instanceof Response) return documents;
  return { title, summary, body, imageId, documents, published: payload?.published !== false };
}

async function validateDocuments(value, env) {
  if (value === undefined) value = [];
  if (!Array.isArray(value) || value.length > MAX_DOCUMENTS_PER_ARTICLE ||
      value.some(id => typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) ||
      new Set(value).size !== value.length) {
    return json({ error: 'Choose up to 5 valid PDF documents.' }, 400);
  }
  const documents = [];
  for (const id of value) {
    const stored = await env.KV.get(`news:document:${id}`);
    if (!stored) return json({ error: 'Upload each PDF again before publishing.' }, 400);
    const document = JSON.parse(stored);
    documents.push({ id, name: document.name });
  }
  return documents;
}

async function updateNews(id, request, env, actor) {
  const key = `news:post:${id}`;
  const stored = await env.KV.get(key);
  if (!stored) return json({ error: 'Update not found' }, 404);
  const existing = JSON.parse(stored);
  const payload = await readJson(request);
  if (payload instanceof Response) return payload;
  const fields = await validateNews(payload, env);
  if (fields instanceof Response) return fields;
  const post = { ...existing, ...fields };
  const changedFields = Object.keys(fields).filter(key => JSON.stringify(existing[key]) !== JSON.stringify(fields[key]));
  await env.KV.put(key, JSON.stringify(post));
  if (existing.imageId && existing.imageId !== post.imageId) {
    await env.KV.delete(`news:image:${existing.imageId}`);
  }
  await deleteUnusedDocuments(env, (existing.documents || []).map(document => document.id), id);
  await writeAudit(env, actor, 'news.updated', `Updated news "${post.title}" (fields: ${changedFields.join(', ') || 'no content changes'})`);
  return json({ post });
}

async function uploadImage(request, env, actor) {
  if (Number(request.headers.get('Content-Length') || 0) > MAX_UPLOAD_BYTES) {
    return json({ error: 'Images must be smaller than 1 MB.' }, 413);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Choose an image to upload.' }, 400);
  }
  const file = form.get('image');
  if (!(file instanceof File) || file.size === 0) {
    return json({ error: 'Choose a valid image to upload.' }, 400);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return json({ error: 'Images must be smaller than 1 MB.' }, 413);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = detectImageType(bytes);
  if (!contentType || contentType !== file.type) {
    return json({ error: 'Upload a valid JPG, PNG or WebP image.' }, 400);
  }
  const id = crypto.randomUUID();
  await env.KV.put(`news:image:${id}`, JSON.stringify({ contentType, base64: encodeBase64(bytes) }));
  await writeAudit(env, actor, 'news.image_uploaded', `Uploaded cover image ${id}`);
  return json({ id }, 201);
}

async function uploadDocument(request, env, actor) {
  if (Number(request.headers.get('Content-Length') || 0) > MAX_DOCUMENT_UPLOAD_BYTES) {
    return json({ error: 'PDF documents must be smaller than 4 MB.' }, 413);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Choose a PDF document to upload.' }, 400);
  }
  const file = form.get('document');
  if (!(file instanceof File) || file.size === 0) return json({ error: 'Choose a valid PDF document.' }, 400);
  if (file.size > MAX_DOCUMENT_BYTES) return json({ error: 'PDF documents must be smaller than 4 MB.' }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type !== 'application/pdf' || !isPdf(bytes)) {
    return json({ error: 'Upload a valid PDF document.' }, 400);
  }
  const name = sanitizeFilename(file.name);
  const id = crypto.randomUUID();
  await env.KV.put(`news:document:${id}`, JSON.stringify({ contentType: 'application/pdf', name, size: bytes.length, base64: encodeBase64(bytes) }));
  await writeAudit(env, actor, 'news.document_uploaded', `Uploaded news document "${name}" (${id})`);
  return json({ id, name }, 201);
}

async function createPublicDocument(request, env, actor) {
  if (Number(request.headers.get('Content-Length') || 0) > MAX_DOCUMENT_UPLOAD_BYTES) {
    return json({ error: 'PDF documents must be smaller than 4 MB.' }, 413);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Choose a PDF document to publish.' }, 400);
  }
  const title = typeof form.get('title') === 'string' ? form.get('title').trim() : '';
  const description = typeof form.get('description') === 'string' ? form.get('description').trim() : '';
  const file = form.get('document');
  if (!title || title.length > 120 || !description || description.length > 500) {
    return json({ error: 'Add a title (up to 120 characters) and a description (up to 500 characters).' }, 400);
  }
  if (!(file instanceof File) || file.size === 0) return json({ error: 'Choose a valid PDF document.' }, 400);
  if (file.size > MAX_DOCUMENT_BYTES) return json({ error: 'PDF documents must be smaller than 4 MB.' }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type !== 'application/pdf' || !isPdf(bytes)) {
    return json({ error: 'Upload a valid PDF document.' }, 400);
  }
  const id = crypto.randomUUID();
  const name = sanitizeFilename(file.name);
  const createdAt = new Date().toISOString();
  const document = { id, title, description, name, size: bytes.length, createdAt };
  await env.KV.put(`news:document:${id}`, JSON.stringify({ contentType: 'application/pdf', name, size: bytes.length, createdAt, base64: encodeBase64(bytes) }));
  await env.KV.put(`documents:public:${id}`, JSON.stringify(document));
  await writeAudit(env, actor, 'document.published', `Published public document "${title}" (${id})`);
  return json({ document }, 201);
}

async function describePublicDocument(request, env) {
  if (Number(request.headers.get('Content-Length') || 0) > MAX_DOCUMENT_UPLOAD_BYTES) {
    return json({ error: 'PDF documents must be smaller than 4 MB.' }, 413);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Choose a PDF document to describe.' }, 400);
  }
  const title = typeof form.get('title') === 'string' ? form.get('title').trim() : '';
  const file = form.get('document');
  if (!title || title.length > 120) {
    return json({ error: 'Add a title of up to 120 characters before generating a description.' }, 400);
  }
  if (!(file instanceof File) || file.size === 0) return json({ error: 'Choose a valid PDF document.' }, 400);
  if (file.size > MAX_DOCUMENT_BYTES) return json({ error: 'PDF documents must be smaller than 4 MB.' }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type !== 'application/pdf' || !isPdf(bytes)) {
    return json({ error: 'Upload a valid PDF document.' }, 400);
  }

  const result = await describeDocument({
    title,
    filename: sanitizeFilename(file.name),
    base64: encodeBase64(bytes),
  }, env);
  if (result.error) {
    const status = result.error.includes('not configured') ? 503 : result.error.includes('usage limit') ? 429 : 502;
    return json({ error: result.error }, status);
  }
  return json({ description: result.description });
}

async function listPublicDocuments(env) {
  return listRecords(env, 'documents:public:');
}

async function deletePublicDocument(id, env, actor) {
  const key = `documents:public:${id}`;
  const stored = await env.KV.get(key);
  if (!stored) return json({ error: 'Document not found' }, 404);
  const document = JSON.parse(stored);
  await env.KV.delete(key);
  const posts = await listNews(env, true);
  const stillAttached = posts.some(post => (post.documents || []).some(item => item.id === id));
  if (!stillAttached) await env.KV.delete(`news:document:${id}`);
  await writeAudit(env, actor, 'document.unpublished', `Removed public document "${document.title}" (${id})`);
  return json({ deleted: true });
}

function isPdf(bytes) {
  return bytes.length >= 8 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 &&
    bytes[3] === 0x46 && bytes[4] === 0x2d && bytes[5] >= 0x30 && bytes[5] <= 0x39 &&
    bytes[6] === 0x2e && bytes[7] >= 0x30 && bytes[7] <= 0x39;
}

function sanitizeFilename(value) {
  const name = String(value || 'document.pdf').normalize('NFKC').replace(/[\/\\\u0000-\u001f\u007f]/g, '_').trim().slice(0, 120);
  return name.toLowerCase().endsWith('.pdf') ? name : `${name || 'document'}.pdf`;
}

function detectImageType(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return null;
}

async function listNews(env, includeDrafts) {
  const posts = [];
  let cursor;
  do {
    const page = await env.KV.list({ prefix: 'news:post:', cursor, limit: 1000 });
    const values = await Promise.all(page.keys.map(key => env.KV.get(key.name)));
    for (const value of values) {
      if (!value) continue;
      const post = JSON.parse(value);
      if (includeDrafts || post.published) posts.push(post);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function deleteUnusedDocuments(env, documentIds, ignoredPostId) {
  const posts = await listNews(env, true);
  for (const id of documentIds) {
    const stillUsed = posts.some(post => post.id !== ignoredPostId && (post.documents || []).some(document => document.id === id));
    if (!stillUsed) await env.KV.delete(`news:document:${id}`);
  }
}

async function deleteNews(id, env, actor) {
  const key = `news:post:${id}`;
  const stored = await env.KV.get(key);
  if (!stored) return json({ error: 'Update not found' }, 404);
  const post = JSON.parse(stored);
  await Promise.all([
    env.KV.delete(key),
    post.imageId ? env.KV.delete(`news:image:${post.imageId}`) : Promise.resolve(),
  ]);
  await deleteUnusedDocuments(env, (post.documents || []).map(document => document.id), id);
  await writeAudit(env, actor, 'news.deleted', `Deleted news: ${post.title}`);
  return json({ deleted: true });
}

function encodeBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function decodeBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function encodeBase64Url(buffer) {
  return encodeBase64(new Uint8Array(buffer)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), char => char.charCodeAt(0));
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}
