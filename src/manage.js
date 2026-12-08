export const MANAGE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Site management — StandUp AI</title>
  <style>
    :root{color-scheme:dark;--paper:#0B0F19;--surface:#131A2A;--ink:#F8FAFC;--muted:#94A3B8;--line:#263248;--blue:#3B82F6;--lime:#A3E635;--white:#F8FAFC}
    *{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,sans-serif}
    a{color:var(--blue)}button,input,textarea,select{font:inherit}button{cursor:pointer}.shell{max-width:1100px;margin:auto;padding:28px 22px 72px}
    header{display:flex;justify-content:space-between;align-items:center;gap:14px;padding-bottom:18px;border-bottom:1px solid var(--line)}
    h1{font-size:clamp(32px,5vw,48px);line-height:1.1;letter-spacing:-.04em;margin:28px 0 6px}h2{font-size:22px;margin:0 0 6px}
    .muted,.help{color:var(--muted)}.help{font-size:13px;margin:4px 0 12px}.tabs{display:flex;gap:8px;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin;margin:24px 0;padding:2px 0 8px}
    .tabs a{flex:none;padding:9px 13px;border:1px solid var(--line);border-radius:8px;background:var(--surface);text-decoration:none;font-weight:650;white-space:nowrap}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:18px}
    .panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:22px;margin:0 0 18px;min-width:0}
    label{display:block;font-size:13px;font-weight:700;margin:14px 0 5px}
    input[type=text],input[type=email],textarea,select{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:#0F1625;color:var(--ink)}
    input[type=file]{max-width:100%;color:var(--muted)}input[type=checkbox]{accent-color:var(--lime)}
    textarea{min-height:110px;resize:vertical}.row{display:flex;align-items:center;gap:9px}.row>*{flex:1}
    .btn{border:1px solid var(--lime);border-radius:8px;background:var(--lime);color:var(--paper);padding:10px 14px;font-weight:700;min-height:42px}
    .btn.secondary{border-color:var(--line);background:var(--surface);color:var(--ink)}.btn.danger{border-color:#55323C;background:#211721;color:#FDA4AF}
    .actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}.message{min-height:22px;font-size:13px;color:var(--muted)}.message.error{color:#FDA4AF}.message.success{color:var(--lime)}
    .item{border-top:1px solid var(--line);padding:13px 0}.item:first-child{margin-top:12px}.item-title{font-weight:700}.item p{margin:5px 0;white-space:pre-wrap;overflow-wrap:anywhere}
    .badge{display:inline-block;padding:2px 8px;border:1px solid var(--line);border-radius:99px;color:var(--muted);font-size:12px}
    .image-preview{display:block;max-width:240px;max-height:140px;margin-top:10px;border-radius:8px}.hidden{display:none!important}
    .file-list{margin:8px 0;padding-left:22px;color:var(--muted);font-size:13px}.mail-preview{padding:16px;border:1px solid var(--line);border-radius:8px;background:#0F1625;white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto}.danger-copy{color:#FDA4AF}
    .document-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px}
    @media(max-width:860px){.grid{grid-template-columns:minmax(0,1fr)}}
    @media(max-width:600px){.shell{padding:16px 12px 48px}header{align-items:flex-start}.panel{padding:16px}.grid{gap:10px}.tabs{margin:16px -12px;padding:2px 12px 8px}.actions{gap:8px}.actions .btn,.document-actions .btn{flex:1 1 100%;min-height:46px}.panel input[type=text],.panel input[type=email],.panel textarea,.panel select{font-size:16px}.item{overflow-wrap:anywhere}}
  </style>
</head>
<body>
<main class="shell">
  <header><a href="/in">← Internal workspace</a><form action="/in/logout" method="post"><button class="btn secondary">Sign out</button></form></header>
  <h1>Site management</h1><p class="muted">Changes are recorded with your account. Internal reports are visible only to authorized project managers.</p>
  <nav class="tabs"><a href="#news">News</a><a href="#documents">Public documents</a><a href="#newsletter">Newsletter</a><a href="#sponsor-email">Sponsor email</a><a href="#content">Homepage &amp; roadmap</a><a href="#reports">Internal reports</a><a href="#audit">Change log</a></nav>
  <div class="grid">
    <section class="panel" id="news">
      <h2>News</h2><p class="help">Create, edit, publish, unpublish, or remove updates.</p>
      <form id="newsForm">
        <label for="newsTitle">Headline</label><input id="newsTitle" type="text" maxlength="120" required>
        <label for="newsSummary">Short introduction</label><input id="newsSummary" type="text" maxlength="240" required>
        <label for="newsBody">Story</label><textarea id="newsBody" maxlength="10000" required></textarea>
        <div class="actions"><button id="expandNews" type="button" class="btn secondary">Expand draft with free AI</button></div>
        <p class="help">Sends the headline, summary, and draft to OpenRouter. Review every suggestion; AI can make mistakes.</p>
        <label for="newsImage">Cover image (optional)</label><input id="newsImage" type="file" accept="image/jpeg,image/png,image/webp">
        <p class="help">JPG, PNG or WebP, resized in your browser and limited to 1 MB.</p><img id="imagePreview" class="image-preview hidden" alt="Cover preview">
        <label><input id="newsPublished" type="checkbox" checked> Published on the public homepage</label>
        <div class="actions"><button id="saveNews" class="btn">Publish update</button><button id="clearNews" type="reset" class="btn secondary">Clear</button></div><p id="newsMessage" class="message" aria-live="polite"></p>
      </form><div id="newsList"></div>
    </section>
    <section class="panel" id="documents">
      <h2>Public documents</h2><p class="help">Upload PDFs for the public library at <a href="/documents" target="_blank" rel="noopener">/documents</a>. Each file can be up to 4 MB.</p>
      <form id="publicDocumentForm">
        <label for="publicDocumentTitle">Title</label><input id="publicDocumentTitle" type="text" maxlength="120" required>
        <label for="publicDocumentDescription">Short description</label><textarea id="publicDocumentDescription" maxlength="500" required></textarea>
        <div class="actions"><button id="describeDocument" type="button" class="btn secondary">Write description with OpenRouter AI</button></div>
        <p class="help">OpenRouter reads the PDF to suggest a description. Review and edit it before publishing; do not upload sensitive information.</p>
        <label for="publicDocumentFile">PDF document</label><input id="publicDocumentFile" type="file" accept="application/pdf,.pdf" required>
        <div class="actions"><button id="publishDocument" class="btn">Publish document</button></div><p id="documentMessage" class="message" aria-live="polite"></p>
      </form>
      <div id="publicDocumentList"></div>
    </section>
    <section class="panel" id="newsletter">
      <h2>Waitlist newsletter</h2><p class="help">One message per subscribed waitlist address. Unsubscribed addresses are skipped. The verified StandUp AI sender is used.</p>
      <p id="newsletterCount" class="badge" aria-live="polite">Checking subscribed addresses…</p>
      <form id="newsletterForm">
        <label for="newsletterSubject">Subject</label><input id="newsletterSubject" type="text" maxlength="180" required>
        <label for="newsletterFormat">Message format</label><select id="newsletterFormat"><option value="text">Plain text</option><option value="html">HTML</option></select>
        <label for="newsletterBody">Message</label><textarea id="newsletterBody" maxlength="30000" required placeholder="Write plain text or paste trusted email HTML."></textarea>
        <p class="help">HTML is sent as written, followed by a required unsubscribe footer. Your request is split into provider batches.</p>
        <div class="actions"><button id="sendNewsletter" class="btn">Review and send newsletter</button></div><p id="newsletterMessage" class="message" aria-live="polite"></p>
      </form>
    </section>
    <section class="panel" id="sponsor-email">
      <h2>Email a sponsor</h2><p class="help">The message is sent from StandUp AI's verified sender, not your personal mailbox. A fixed text and visual signature is always appended.</p>
      <form id="sponsorForm">
        <label for="sponsorRecipient">Recipient email</label><input id="sponsorRecipient" type="email" maxlength="254" required>
        <label for="sponsorSubject">Subject</label><input id="sponsorSubject" type="text" maxlength="180" required>
        <label for="sponsorFormat">Message format</label><select id="sponsorFormat"><option value="text">Plain text</option><option value="html">HTML</option></select>
        <label for="sponsorBody">Message</label><textarea id="sponsorBody" maxlength="30000" required placeholder="Write your message. The founder signature is appended automatically."></textarea>
        <p class="help">Signature: Vasil Terziev · Founder of StandupAI · vasko@vasko.blog</p>
        <div class="actions"><button id="sendSponsor" class="btn">Review and send email</button></div><p id="sponsorMessage" class="message" aria-live="polite"></p>
      </form>
    </section>
    <section class="panel" id="content">
      <h2>Homepage &amp; roadmap</h2><p class="help">Plain text only; content is rendered as text, not HTML.</p>
      <form id="contentForm">
        <label for="heroLead">Homepage introduction</label><textarea id="heroLead" maxlength="700" required></textarea>
        <label for="heroTitleFirst">Main title — first line</label><input id="heroTitleFirst" type="text" maxlength="80" required>
        <label for="heroTitleSecond">Main title — second line</label><input id="heroTitleSecond" type="text" maxlength="80" required>
        <label for="missionTitle">Mission heading</label><textarea id="missionTitle" maxlength="300" required></textarea>
        <h3>Purpose statements</h3><div id="missionFields"></div>
        <label for="roadmapIntro">Roadmap introduction</label><textarea id="roadmapIntro" maxlength="500" required></textarea>
        <div id="roadmapFields"></div>
        <label for="contributeTitle">Get involved heading</label><input id="contributeTitle" type="text" maxlength="200" required>
        <label for="contributeBody">Get involved text</label><textarea id="contributeBody" maxlength="600" required></textarea>
        <div class="actions"><button class="btn">Save homepage and roadmap</button></div><p id="contentMessage" class="message" aria-live="polite"></p>
      </form>
    </section>
    <section class="panel" id="reports">
      <h2>Internal reports</h2><p class="help">Private team records for incidents, risks, and follow-up. Not a public submission form.</p>
      <form id="reportForm">
        <label for="reportTitle">Report title</label><input id="reportTitle" type="text" maxlength="120" required>
        <label for="reportType">Category</label><select id="reportType"><option>Incident</option><option>Risk</option><option>Content correction</option><option>Operational issue</option><option>Other</option></select>
        <label for="reportDetails">Details and follow-up</label><textarea id="reportDetails" maxlength="4000" required></textarea>
        <div class="actions"><button class="btn">Create internal report</button></div><p id="reportMessage" class="message" aria-live="polite"></p>
      </form><div id="reportList"></div>
    </section>
    <section class="panel" id="audit">
      <h2>Change log</h2><p class="help">Content and report changes include the account, action, and timestamp.</p>
      <div class="actions"><a class="btn secondary" href="/in/api/admin/audit.csv">Download CSV</a></div><div id="auditList"></div>
    </section>
  </div>
</main>
<script>
(() => {
  const $ = id => document.getElementById(id);
  let editingId = null, selectedImageId = null, selectedImage = null, selectedDocumentIds = [];
  const api = async (path, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(path, { ...options, headers, cache: 'no-store' });
    const data = response.status === 204 ? {} : await response.json().catch(() => ({ error: 'Unexpected server response' }));
    if (response.status === 401) { location.assign('/in/login'); throw new Error('Your session expired'); }
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  };
  const message = (id, text, error = false) => { $(id).textContent = text; $(id).className = 'message' + (error ? ' error' : ' success'); };
  const clearNews = () => { editingId = null; selectedImageId = null; selectedImage = null; selectedDocumentIds=[]; $('newsForm').reset(); $('newsPublished').checked = true; $('saveNews').textContent = 'Publish update'; $('imagePreview').classList.add('hidden'); };

  $('newsForm').addEventListener('reset', () => { editingId = null; selectedImageId = null; selectedImage = null; selectedDocumentIds=[]; $('saveNews').textContent = 'Publish update'; $('imagePreview').classList.add('hidden'); });
  $('clearNews').addEventListener('click', clearNews);
  $('expandNews').addEventListener('click',async()=>{
    const button=$('expandNews');
    if(!$('newsTitle').value.trim()||!$('newsBody').value.trim()){message('newsMessage','Add a headline and draft before asking AI to expand it.',true);return;}
    button.disabled=true;button.textContent='Expanding draft…';message('newsMessage','Sending this draft to OpenRouter for editing.');
    try{const result=await api('/in/api/admin/news/expand',{method:'POST',body:JSON.stringify({title:$('newsTitle').value,summary:$('newsSummary').value,body:$('newsBody').value})});$('newsBody').value=result.expanded;message('newsMessage','AI draft ready. Review and edit it before publishing.');}
    catch(error){message('newsMessage',error.message,true);}
    finally{button.disabled=false;button.textContent='Expand draft with free AI';}
  });
  $('newsImage').addEventListener('change', async () => {
    const file = $('newsImage').files[0]; selectedImage = null; selectedImageId = null;
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) { message('newsMessage','Choose a JPG, PNG, or WebP image.',true); return; }
    try {
      const bitmap = await createImageBitmap(file), scale = Math.min(1,1600/bitmap.width,1200/bitmap.height);
      const canvas = document.createElement('canvas'); canvas.width=Math.max(1,Math.round(bitmap.width*scale)); canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close();
      selectedImage = await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not process image.')),'image/webp',.82));
      if (selectedImage.size > 1048576) throw new Error('Image is over 1 MB.');
      $('imagePreview').src=URL.createObjectURL(selectedImage); $('imagePreview').classList.remove('hidden');
    } catch (error) { message('newsMessage',error.message,true); }
  });
  $('newsForm').addEventListener('submit',async event=>{
    event.preventDefault(); $('saveNews').disabled=true;
    try {
      if (selectedImage) { const form = new FormData(); form.append('image',selectedImage,'cover.webp'); selectedImageId=(await api('/in/api/admin/image',{method:'POST',body:form})).id; }
      const payload={title:$('newsTitle').value,summary:$('newsSummary').value,body:$('newsBody').value,imageId:selectedImageId,documents:selectedDocumentIds.map(document=>document.id),published:$('newsPublished').checked};
      await api(editingId?'/in/api/admin/news/'+editingId:'/in/api/admin/news',{method:editingId?'PUT':'POST',body:JSON.stringify(payload)});
      clearNews(); message('newsMessage','Update saved.'); await loadNews();
    } catch(error) { message('newsMessage',error.message,true); }
    finally { $('saveNews').disabled=false; }
  });
  async function loadNews(){
    const {posts}=await api('/in/api/admin/news'); const list=$('newsList'); list.replaceChildren();
    posts.forEach(post=>{
      const item=document.createElement('article');item.className='item';
      const title=document.createElement('div');title.className='item-title';title.textContent=post.title;
      const meta=document.createElement('span');meta.className='badge';meta.textContent=post.published?'Published':'Draft';
      const edit=document.createElement('button');edit.type='button';edit.className='btn secondary';edit.textContent='Edit';
      edit.addEventListener('click',()=>{editingId=post.id;$('newsTitle').value=post.title;$('newsSummary').value=post.summary;$('newsBody').value=post.body;$('newsPublished').checked=post.published;$('saveNews').textContent='Save changes';selectedImageId=post.imageId||null;selectedDocumentIds=post.documents||[];$('newsForm').scrollIntoView({behavior:'smooth'});});
      const remove=document.createElement('button');remove.type='button';remove.className='btn danger';remove.textContent='Delete';
      remove.addEventListener('click',async()=>{if(!confirm('Delete this update?'))return;try{await api('/in/api/admin/news/'+post.id,{method:'DELETE',body:'{}'});await loadNews();}catch(error){message('newsMessage',error.message,true);}});
      item.append(title,meta,edit,remove);list.append(item);
    });
  }
  $('describeDocument').addEventListener('click',async()=>{
    const title=$('publicDocumentTitle').value.trim(), file=$('publicDocumentFile').files[0], button=$('describeDocument');
    if(!title){message('documentMessage','Add a title before generating a description.',true);return;}
    if(!file||file.type!=='application/pdf'||!file.name.toLowerCase().endsWith('.pdf')){message('documentMessage','Choose a PDF document first.',true);return;}
    if(file.size>4*1024*1024){message('documentMessage','PDF documents must be smaller than 4 MB.',true);return;}
    button.disabled=true;message('documentMessage','Reading the PDF and writing a short description…');
    try{
      const form=new FormData();form.append('title',title);form.append('document',file,file.name);
      const result=await api('/in/api/admin/documents/describe',{method:'POST',body:form});
      $('publicDocumentDescription').value=result.description;message('documentMessage','AI description ready. Review and edit it before publishing.');
    }catch(error){message('documentMessage',error.message,true);}
    finally{button.disabled=false;}
  });
  $('publicDocumentForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const file=$('publicDocumentFile').files[0];
    if(!file||file.type!=='application/pdf'||!file.name.toLowerCase().endsWith('.pdf')){message('documentMessage','Choose a PDF document.',true);return;}
    if(file.size>4*1024*1024){message('documentMessage','PDF documents must be smaller than 4 MB.',true);return;}
    const button=$('publishDocument');button.disabled=true;message('documentMessage','Uploading document…');
    try{
      const form=new FormData();form.append('title',$('publicDocumentTitle').value);form.append('description',$('publicDocumentDescription').value);form.append('document',file,file.name);
      await api('/in/api/admin/documents',{method:'POST',body:form});
      $('publicDocumentForm').reset();message('documentMessage','Document published.');await loadPublicDocuments();
    }catch(error){message('documentMessage',error.message,true);}
    finally{button.disabled=false;}
  });
  async function loadPublicDocuments(){
    const {documents}=await api('/in/api/admin/documents');const list=$('publicDocumentList');list.replaceChildren();
    documents.forEach(documentRecord=>{
      const item=document.createElement('article');item.className='item';
      const title=document.createElement('div');title.className='item-title';title.textContent=documentRecord.title;
      const detail=document.createElement('p');detail.textContent=documentRecord.description||documentRecord.name;
      const meta=document.createElement('span');meta.className='badge';meta.textContent='PDF · '+new Date(documentRecord.createdAt).toLocaleDateString();
      const actions=document.createElement('div');actions.className='document-actions';
      const download=document.createElement('a');download.className='btn secondary';download.href='/documents/'+encodeURIComponent(documentRecord.id);download.textContent='Download PDF';download.target='_blank';download.rel='noopener';
      const remove=document.createElement('button');remove.type='button';remove.className='btn danger';remove.textContent='Remove from public library';
      remove.addEventListener('click',async()=>{if(!confirm('Remove this document from the public library?'))return;try{await api('/in/api/admin/documents/'+documentRecord.id,{method:'DELETE',body:'{}'});await loadPublicDocuments();}catch(error){message('documentMessage',error.message,true);}});
      actions.append(download,remove);item.append(title,detail,meta,actions);list.append(item);
    });
  }
  async function loadContent(){
    const {content}=await api('/in/api/admin/content');$('heroLead').value=content.heroLead;$('heroTitleFirst').value=content.heroTitleFirst;$('heroTitleSecond').value=content.heroTitleSecond;$('missionTitle').value=content.missionTitle;$('roadmapIntro').value=content.roadmapIntro;$('contributeTitle').value=content.contributeTitle;$('contributeBody').value=content.contributeBody;
    const mission=$('missionFields');mission.replaceChildren();
    content.missionRows.forEach((entry,index)=>{const group=document.createElement('fieldset');group.className='item';const legend=document.createElement('legend');legend.textContent='Purpose statement '+(index+1);group.append(legend);for(const[key,label,max,tag]of[['title','Heading',100,'input'],['body','Description',500,'textarea']]){const id='mission-'+index+'-'+key;const l=document.createElement('label');l.htmlFor=id;l.textContent=label;const input=document.createElement(tag);input.id=id;if(tag==='input')input.type='text';input.maxLength=max;input.value=entry[key];group.append(l,input);}mission.append(group);});
    const fields=$('roadmapFields');fields.replaceChildren();
    content.roadmap.forEach((entry,index)=>{
      const group=document.createElement('fieldset');group.className='item';const legend=document.createElement('legend');legend.textContent='Roadmap quarter '+(index+1);group.append(legend);
      for(const [key,label,max] of [['phase','Phase',100],['milestone','Milestone',400]]){const name='roadmap-'+index+'-'+key;const l=document.createElement('label');l.htmlFor=name;l.textContent=label;const input=document.createElement(key==='milestone'?'textarea':'input');input.id=name;if(key==='phase')input.type='text';input.maxLength=max;input.value=entry[key];group.append(l,input);}
      const label=document.createElement('label');label.htmlFor='roadmap-'+index+'-status';label.textContent='Status';const select=document.createElement('select');select.id='roadmap-'+index+'-status';for(const status of ['Planned','In Progress','Complete']){const option=document.createElement('option');option.textContent=status;select.append(option);}select.value=entry.status;group.append(label,select);fields.append(group);
    });
  }
  $('contentForm').addEventListener('submit',async event=>{
    event.preventDefault();const roadmap=$('roadmapFields').querySelectorAll('fieldset');
    const missionRows=$('missionFields').querySelectorAll('fieldset');
    const content={heroTitleFirst:$('heroTitleFirst').value,heroTitleSecond:$('heroTitleSecond').value,heroLead:$('heroLead').value,missionTitle:$('missionTitle').value,missionRows:Array.from(missionRows,group=>({title:group.querySelector('input').value,body:group.querySelector('textarea').value})),roadmapIntro:$('roadmapIntro').value,roadmap:Array.from(roadmap,(group,index)=>({phase:group.querySelector('input').value,milestone:group.querySelector('textarea').value,status:group.querySelector('select').value})),contributeTitle:$('contributeTitle').value,contributeBody:$('contributeBody').value};
    try{await api('/in/api/admin/content',{method:'PUT',body:JSON.stringify(content)});message('contentMessage','Homepage and roadmap saved.');}catch(error){message('contentMessage',error.message,true);}
  });
  $('reportForm').addEventListener('submit',async event=>{
    event.preventDefault();try{await api('/in/api/admin/reports',{method:'POST',body:JSON.stringify({title:$('reportTitle').value,category:$('reportType').value,details:$('reportDetails').value})});$('reportForm').reset();message('reportMessage','Internal report created.');await loadReports();}catch(error){message('reportMessage',error.message,true);}
  });
  $('newsletterForm').addEventListener('submit',async event=>{
    event.preventDefault();
    let counts;
    try{counts=await api('/in/api/admin/newsletter/recipients');}
    catch(error){message('newsletterMessage',error.message,true);return;}
    if(!counts.recipients){message('newsletterMessage','There are no subscribed waitlist addresses.',true);return;}
    if(counts.recipients>counts.limit){message('newsletterMessage','There are '+counts.recipients+' subscribers; the single-send limit is '+counts.limit+'. No emails were sent.',true);return;}
    const count=prompt('Send to '+counts.recipients+' subscribed addresses ('+counts.unsubscribed+' unsubscribed addresses will be skipped)? Type SEND to confirm.');
    if(count!=='SEND')return;
    const button=$('sendNewsletter');button.disabled=true;message('newsletterMessage','Sending newsletter…');
    try{
      const result=await api('/in/api/admin/newsletter',{method:'POST',body:JSON.stringify({subject:$('newsletterSubject').value,format:$('newsletterFormat').value,body:$('newsletterBody').value})});
      message('newsletterMessage','Accepted by email provider for '+result.sent+' of '+result.recipients+' subscribers.'+(result.failed?' '+result.failed+' failed; see the change log.':''),Boolean(result.failed));
      await loadAudit();
    }catch(error){message('newsletterMessage',error.message,true);await loadAudit().catch(()=>{});}
    finally{button.disabled=false;}
  });
  $('sponsorForm').addEventListener('submit',async event=>{
    event.preventDefault();
    if(!confirm('Send this email to '+$('sponsorRecipient').value+'? The fixed founder signature will be appended.'))return;
    const button=$('sendSponsor');button.disabled=true;message('sponsorMessage','Sending email…');
    try{
      await api('/in/api/admin/sponsor-email',{method:'POST',body:JSON.stringify({to:$('sponsorRecipient').value,subject:$('sponsorSubject').value,format:$('sponsorFormat').value,body:$('sponsorBody').value})});
      message('sponsorMessage','Email accepted by the provider.');$('sponsorForm').reset();await loadAudit();
    }catch(error){message('sponsorMessage',error.message,true);await loadAudit().catch(()=>{});}
    finally{button.disabled=false;}
  });
  async function loadReports(){
    const {reports}=await api('/in/api/admin/reports');const list=$('reportList');list.replaceChildren();
    reports.forEach(report=>{const item=document.createElement('article');item.className='item';const title=document.createElement('div');title.className='item-title';title.textContent=report.title;const detail=document.createElement('p');detail.textContent=report.details;const meta=document.createElement('span');meta.className='badge';meta.textContent=report.category+' · '+report.status+' · '+new Date(report.createdAt).toLocaleString()+' · '+(report.createdBy.email||report.createdBy.id);const select=document.createElement('select');for(const status of ['Open','In progress','Resolved']){const option=document.createElement('option');option.textContent=status;select.append(option);}select.value=report.status;select.addEventListener('change',async()=>{try{await api('/in/api/admin/reports/'+report.id,{method:'PATCH',body:JSON.stringify({status:select.value})});await loadReports();}catch(error){message('reportMessage',error.message,true);}});item.append(title,detail,meta,select);list.append(item);});
  }
  async function loadAudit(){
    const {entries}=await api('/in/api/admin/audit');const list=$('auditList');list.replaceChildren();
    entries.forEach(entry=>{const item=document.createElement('article');item.className='item';const title=document.createElement('div');title.className='item-title';title.textContent=entry.action;const detail=document.createElement('p');detail.textContent=entry.summary+' · '+(entry.actor.email||entry.actor.id||'Project manager');const time=document.createElement('span');time.className='badge';time.textContent=new Date(entry.createdAt).toLocaleString();item.append(title,detail,time);list.append(item);});
  }
  async function loadNewsletterRecipientCount(){
    const counts=await api('/in/api/admin/newsletter/recipients');
    $('newsletterCount').textContent=counts.recipients+' subscribed · '+counts.unsubscribed+' unsubscribed';
  }
  Promise.all([loadNews(),loadPublicDocuments(),loadContent(),loadReports(),loadAudit(),loadNewsletterRecipientCount()]).catch(error=>{console.error(error);for(const id of ['newsMessage','documentMessage','contentMessage','reportMessage'])message(id,error.message,true);});
})();
</script>
</body>
</html>`;
