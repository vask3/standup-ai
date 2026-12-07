const SESSION_COOKIE = 'standup_admin';
const SESSION_SECONDS = 12 * 60 * 60;
const MAX_IMAGE_BYTES = 1024 * 1024;
const MAX_UPLOAD_BYTES = MAX_IMAGE_BYTES + 16 * 1024;
const MAX_ARTICLES = 24;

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

export async function handleAdminRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path === '/api/admin/login' && method === 'POST') return login(request, env);
  if (!path.startsWith('/api/admin/')) return json({ error: 'Not found' }, 404);
  if (method !== 'GET' && request.headers.get('Origin') !== url.origin) {
    return json({ error: 'Invalid request origin' }, 403);
  }
  if (!(await isAuthenticated(request, env))) return json({ error: 'Authentication required' }, 401);

  if (path === '/api/admin/session' && method === 'GET') return json({ authenticated: true });
  if (path === '/api/admin/logout' && method === 'POST') {
    return new Response(null, {
      status: 204,
      headers: { 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` },
    });
  }
  if (path === '/api/admin/news' && method === 'GET') {
    return json({ posts: await listNews(env, true) });
  }
  if (path === '/api/admin/news' && method === 'POST') return createNews(request, env);
  if (path === '/api/admin/image' && method === 'POST') return uploadImage(request, env);

  const deleteMatch = path.match(/^\/api\/admin\/news\/([a-f0-9-]+)$/);
  if (deleteMatch && method === 'DELETE') return deleteNews(deleteMatch[1], env);
  return json({ error: 'Not found' }, 404);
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
  return json({ error: 'Not found' }, 404);
}

async function login(request, env) {
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid request origin' }, 403);
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 16) {
    return json({ error: 'Admin access is not configured with a strong password.' }, 503);
  }
  if (Number(request.headers.get('Content-Length') || 0) > 2048) {
    return json({ error: 'Request is too large.' }, 413);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const attemptsKey = `admin:attempts:${ip}`;
  let attempts;
  try {
    attempts = Number(await env.KV.get(attemptsKey) || 0);
  } catch (error) {
    console.error('Could not check admin login rate limit:', error);
    return json({ error: 'Admin login is temporarily unavailable' }, 503);
  }
  if (attempts >= 8) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
  if (typeof payload?.password !== 'string' || payload.password.length > 256 || !(await secureEqual(payload.password, env.ADMIN_PASSWORD))) {
    try {
      await env.KV.put(attemptsKey, String(attempts + 1), { expirationTtl: 900 });
    } catch (error) {
      console.error('Could not record admin login failure:', error);
      return json({ error: 'Admin login is temporarily unavailable' }, 503);
    }
    return json({ error: 'Incorrect password' }, 401);
  }

  try {
    await env.KV.delete(attemptsKey);
  } catch (error) {
    console.error('Could not clear admin login failures:', error);
  }
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = await signSession(expires, env.ADMIN_PASSWORD);
  return new Response(JSON.stringify({ authenticated: true }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Set-Cookie': `${SESSION_COOKIE}=${expires}.${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`,
    },
  });
}

async function isAuthenticated(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.split(';').map(part => part.trim()).find(part => part.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return false;
  const [expiresText, signature] = match.slice(SESSION_COOKIE.length + 1).split('.');
  const expires = Number(expiresText);
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now() / 1000) || !/^[A-Za-z0-9_-]{43}$/.test(signature || '')) return false;
  return crypto.subtle.verify(
    'HMAC',
    await sessionKey(env.ADMIN_PASSWORD),
    decodeBase64Url(signature),
    new TextEncoder().encode(expiresText),
  );
}

async function signSession(expires, password) {
  const signature = await crypto.subtle.sign(
    'HMAC',
    await sessionKey(password),
    new TextEncoder().encode(String(expires)),
  );
  return encodeBase64Url(signature);
}

async function sessionKey(password) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function secureEqual(first, second) {
  const encoder = new TextEncoder();
  const [firstHash, secondHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(first)),
    crypto.subtle.digest('SHA-256', encoder.encode(second)),
  ]);
  const a = new Uint8Array(firstHash);
  const b = new Uint8Array(secondHash);
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ b[i];
  return mismatch === 0;
}

async function createNews(request, env) {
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
  const post = {
    id: crypto.randomUUID(),
    title,
    summary,
    body,
    imageId,
    createdAt: new Date().toISOString(),
    published: true,
  };
  await env.KV.put(`news:post:${post.id}`, JSON.stringify(post));
  return json({ post }, 201);
}

async function uploadImage(request, env) {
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
  return json({ id }, 201);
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

async function deleteNews(id, env) {
  const key = `news:post:${id}`;
  const stored = await env.KV.get(key);
  if (!stored) return json({ error: 'Update not found' }, 404);
  const post = JSON.parse(stored);
  await Promise.all([
    env.KV.delete(key),
    post.imageId ? env.KV.delete(`news:image:${post.imageId}`) : Promise.resolve(),
  ]);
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
