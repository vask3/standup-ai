const DOCUMENTS = {
  '/in/business-continuity': {
    title: 'Business Continuity & Recovery Plan',
    description: 'StandUp AI internal plan for responding to service disruptions and recovering operations.',
    content: `
      <p class="meta">Document owner: StandUp AI Project Lead · Operational owner: Designated Maintainer<br>
      Adopted: 8 December 2026 · Version 1.0 · Next review: 8 June 2027<br>
      Contact: <a href="mailto:hello@vasko.blog">hello@vasko.blog</a></p>

      <h2>Purpose and scope</h2>
      <p>This plan guides the team through an outage, data loss, compromised account, or failure of a service needed to operate StandUp AI. It covers the website and Cloudflare Worker, Cloudflare KV, domain and DNS, Resend email delivery, and the source-code repository.</p>

      <h2>Recovery objectives</h2>
      <ul>
        <li><strong>Recovery time objective:</strong> restore the public website or provide a clear service-status notice within one business day of confirming an incident.</li>
        <li><strong>Recovery point objective:</strong> no more than seven calendar days of waitlist or content changes should be lost, provided the scheduled backup procedure below is operating and has been verified.</li>
      </ul>
      <p>These are team targets, not service guarantees. Until a successful backup and restore test has been recorded, the recovery point objective is not met and an outage must be treated as a potential data-loss event.</p>

      <h2>Preparation and backups</h2>
      <ul>
        <li>The Designated Maintainer checks the Worker, KV binding, domain, and email configuration at least monthly.</li>
        <li>At least once every seven days, the Designated Maintainer creates an export of the KV data needed to restore the waitlist, news posts, and associated media. Store it encrypted in an access-controlled location separate from the production account.</li>
        <li>Limit backup access to the Project Lead and Designated Maintainer. Do not put personal data, API keys, passwords, or other secrets in the source-code repository or an unencrypted backup.</li>
        <li>Keep the current source code and deployment configuration in the project repository. Store production secrets only in the relevant provider's secret manager.</li>
        <li>Every three months, restore a backup in a non-production environment and record the date, result, and any corrective action. Do not use real waitlist data for a test unless strictly necessary and access-controlled.</li>
        <li>Delete expired backups securely. Retain them only as long as needed for recovery and applicable obligations.</li>
      </ul>

      <h2>Response procedure</h2>
      <ol>
        <li>Any team member who notices a disruption reports it to <a href="mailto:hello@vasko.blog">hello@vasko.blog</a>. For an immediate risk to people or personal data, contact the Project Lead and Designated Maintainer at once.</li>
        <li>The Project Lead coordinates the response. The Designated Maintainer investigates the affected service. If either is unavailable, the other takes the lead.</li>
        <li>Record when the issue began, affected services, observed symptoms, actions taken, and decisions. Keep personal information and credentials out of the incident record.</li>
        <li>Contain the issue. If a feature may expose or corrupt information, disable that feature while investigating rather than leave it running in an unsafe state.</li>
        <li>Restore from a verified backup or known-good source revision. Rotate affected credentials if compromise is suspected. Never overwrite production data before preserving available evidence.</li>
        <li>Verify the website, waitlist, news content, and email flow as applicable. The Project Lead posts a clear status update when users are affected.</li>
        <li>If personal data may have been exposed or lost, restrict access to the relevant records, preserve the facts, and promptly seek qualified privacy/legal guidance on notification duties.</li>
        <li>Within five business days after recovery, document the cause, impact, recovery steps, lessons learned, and assigned preventive actions.</li>
      </ol>

      <h2>Review and ownership</h2>
      <p>The Project Lead owns this plan. The Designated Maintainer performs the technical checks and backup tests. The Project Lead reviews this plan every six months and after any material incident or infrastructure change.</p>`,
  },
  '/in/code-of-conduct': {
    title: 'Team Code of Conduct',
    description: 'StandUp AI standards for respectful, safe, and responsible collaboration.',
    content: `
      <p class="meta">Document owner: StandUp AI Project Lead · Applies to: team members, volunteers, mentors, and collaborators<br>
      Adopted: 8 December 2026 · Version 1.0 · Next review: 8 June 2027<br>
      Contact for concerns: <a href="mailto:hello@vasko.blog">hello@vasko.blog</a></p>

      <h2>Our commitment</h2>
      <p>StandUp AI is a youth-led project. Everyone involved helps create a respectful environment where young people can contribute without harassment, pressure, or misuse of their information. This Code applies in project spaces, online communications, events, and activities carried out on behalf of StandUp AI.</p>

      <h2>Expected conduct</h2>
      <ul>
        <li>Treat others with respect. Harassment, discrimination, intimidation, threats, and retaliation are not acceptable.</li>
        <li>Respect boundaries and communicate through approved project channels. Do not request private contact details or unnecessary personal information from young people.</li>
        <li>Use information shared with the team only for its stated project purpose. Keep confidential information private and grant access only to people who need it.</li>
        <li>Do not promise absolute secrecy when someone reports a serious safety concern. Explain that information may need to be shared with the designated people who can help.</li>
        <li>Do not publish statements, images, or content on behalf of StandUp AI without authorization. Obtain appropriate permission before using someone's contribution or story.</li>
        <li>Disclose conflicts of interest and distinguish personal views from official project positions.</li>
        <li>Report safety concerns, suspected data exposure, or breaches of this Code promptly and cooperate honestly with a review.</li>
      </ul>

      <h2>Working with young people</h2>
      <ul>
        <li>Keep communications appropriate, transparent, and project-related. Do not move conversations to private channels to avoid normal oversight.</li>
        <li>Do not arrange one-to-one in-person meetings with a minor. Any project activity involving minors must be planned with the Project Lead and a trusted adult or organization, with suitable consent and safeguarding arrangements.</li>
        <li>Do not ask young people to share sensitive personal experiences for research, promotion, or publication. Participation must be voluntary, and declining must have no negative consequence.</li>
        <li>If someone appears to be in immediate danger, contact local emergency services where appropriate and notify the Project Lead. StandUp AI is not an emergency, counseling, or legal service.</li>
      </ul>

      <h2>Raising a concern</h2>
      <p>Send concerns to <a href="mailto:hello@vasko.blog">hello@vasko.blog</a>, addressed to the StandUp AI Project Lead. Include only information necessary to understand the concern. The Project Lead acknowledges non-urgent reports within three business days and aims to provide an update on next steps within ten business days. Immediate safety concerns should be clearly marked urgent and raised as soon as possible.</p>
      <p>If the concern is about the Project Lead, email the same address with the subject “For the safeguarding contact” so it can be routed to a designated independent mentor or advisor. The team must identify that person before youth activities begin; until then, do not conduct activities requiring an independent safeguarding contact.</p>

      <h2>Review and response</h2>
      <p>The Project Lead reviews reports fairly and shares details only with people needed to address them. Possible actions include a reminder of expectations, a safety plan, restricted access or participation, or ending a person's involvement. The response depends on the circumstances and does not prevent anyone from contacting appropriate external support or authorities.</p>
      <p>No one may retaliate against a person for raising a concern in good faith. This Code is reviewed every six months and after a significant safety incident.</p>`,
  },
  '/in/decision-log': {
    title: 'Decision Log',
    description: 'StandUp AI process and reusable template for recording significant project decisions.',
    content: `
      <p class="meta">Document owner: StandUp AI Project Lead<br>
      Adopted: 8 December 2026 · Version 1.0 · Next review: 8 June 2027<br>
      Questions: <a href="mailto:hello@vasko.blog">hello@vasko.blog</a></p>

      <h2>Purpose</h2>
      <p>The decision log records significant product, safety, privacy, operational, and partnership decisions so the team can understand what was decided, why, and what needs to happen next.</p>

      <h2>When and how to record a decision</h2>
      <ul>
        <li>The person leading a decision creates an entry within five business days after it is made.</li>
        <li>Record the decision owner, date, context, options considered, outcome, rationale, risks, approvals, and follow-up actions.</li>
        <li>For decisions affecting young people, personal data, or high-stakes information, record the safety/privacy review and who approved it before implementation.</li>
        <li>Mark a decision as proposed, approved, rejected, or superseded. Link a replacement decision to the earlier entry rather than silently rewriting history.</li>
        <li>The Project Lead checks open actions monthly and reviews the log every six months.</li>
      </ul>

      <h2>Access and publication</h2>
      <p>Keep the working log in a project-controlled, access-restricted location. Do not include passwords, API keys, personal data, confidential reports, or sensitive details about young people. A public summary may be published only after the Project Lead checks it for privacy and security risks.</p>

      <h2>Copy this entry for each decision</h2>
      <pre><code>Decision ID:
Date:
Title:
Status: Proposed / Approved / Rejected / Superseded
Decision owner:
Approver(s):

Context and problem:
Goals and constraints:
Options considered:
Decision:
Rationale:
Impact on young people:
Safety and privacy review:
Risks and mitigations:
Follow-up actions:
  - Action:
    Owner:
    Due date:
Review date:
Related decision(s) or document(s):</code></pre>

      <h2>Ownership</h2>
      <p>The Project Lead owns the process and ensures entries are retained with the project records. Each decision owner is responsible for a complete entry and for updating the status of their follow-up actions.</p>`,
  },
};

export function getDocument(pathname) {
  return DOCUMENTS[pathname.replace(/\/+$/, '')] ?? null;
}

export function renderPortal() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0B0F19">
  <title>Internal documents — StandUp AI</title>
  <style>
    :root { color-scheme: dark; --paper: #0B0F19; --surface: #131A2A; --ink: #F8FAFC; --muted: #94A3B8; --line: #263248; --blue: #3B82F6; --lime: #A3E635; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--paper); color: var(--ink); font: 17px/1.7 system-ui, sans-serif; }
    main { max-width: 800px; margin: 0 auto; padding: 48px 24px; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    h1 { font-size: clamp(2rem, 6vw, 3.2rem); line-height: 1.1; letter-spacing: -.04em; }
    ul { padding-left: 1.3em; }
    li { margin: 1em 0; }
    a { color: var(--blue); }
    button { border: 1px solid var(--lime); border-radius: 7px; background: var(--lime); color: var(--paper); padding: 9px 13px; font: inherit; cursor: pointer; }
    :focus-visible { outline: 3px solid var(--lime); outline-offset: 3px; }
    @media (max-width: 560px) { main { padding: 24px 16px; } header { align-items: flex-start; } }
  </style>
</head>
<body>
  <main>
    <header><a href="/">StandUp AI</a><form action="/in/logout" method="post"><button type="submit">Sign out</button></form></header>
    <h1>Internal documents</h1>
    <p>These project documents are available to owners and managers of the StandUp project.</p>
    <h2>Manage site</h2>
    <p><a href="/in/manage">Open site management, reports, and change log</a></p>
    <p><a href="/in/manage#documents">Upload and manage public documents</a></p>
    <h2>Project documents</h2>
    <ul>
      <li><a href="/in/business-continuity">Business Continuity &amp; Recovery Plan</a></li>
      <li><a href="/in/code-of-conduct">Team Code of Conduct</a></li>
      <li><a href="/in/decision-log">Decision Log</a></li>
    </ul>
  </main>
</body>
</html>`;
}

export function renderDocument(document) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${document.description}">
  <meta name="theme-color" content="#0B0F19">
  <title>${document.title} — StandUp AI</title>
  <style>
    :root { color-scheme: dark; --paper: #0B0F19; --surface: #131A2A; --ink: #F8FAFC; --muted: #94A3B8; --line: #263248; --accent: #A3E635; --blue: #3B82F6; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--paper); color: var(--ink); font: 17px/1.7 system-ui, sans-serif; }
    a { color: var(--blue); }
    a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 1px solid var(--line); background: var(--surface); }
    header, main, footer { padding: 20px max(24px, calc((100% - 800px) / 2)); }
    header a { font-weight: 700; text-decoration: none; }
    button { border: 1px solid var(--accent); border-radius: 7px; background: var(--accent); color: var(--paper); padding: 8px 12px; font: inherit; cursor: pointer; }
    main { padding-top: 56px; padding-bottom: 64px; }
    h1 { font-size: clamp(2rem, 6vw, 3.2rem); line-height: 1.1; letter-spacing: -.04em; }
    h2 { margin-top: 2.2em; font-size: 1.35rem; line-height: 1.3; }
    li { margin: .55em 0; padding-left: .25em; }
    .meta { padding: 16px 20px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--muted); font-size: .9rem; }
    pre { overflow-x: auto; padding: 20px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); font: .85rem/1.6 ui-monospace, monospace; }
    footer { border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
    @media (max-width: 560px) { header, main, footer { padding-left: 16px; padding-right: 16px; } header { align-items: flex-start; } main { padding-top: 32px; } }
  </style>
</head>
<body>
  <header><a href="/in">Internal documents</a><form action="/in/logout" method="post"><button type="submit">Sign out</button></form></header>
  <main>
    <p><a href="/in">← Back to internal documents</a></p>
    <h1>${document.title}</h1>
    ${document.content}
  </main>
  <footer>StandUp AI · <a href="mailto:hello@vasko.blog">Contact the project</a></footer>
</body>
</html>`;
}

export function renderPublicDocumentsPage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0B0F19">
  <meta name="description" content="Public documents and resources from StandUp AI.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <title>Documents — StandUp AI</title>
  <style>
    :root{color-scheme:dark;--paper:#0B0F19;--surface:#131A2A;--ink:#F8FAFC;--muted:#94A3B8;--line:#263248;--blue:#3B82F6;--lime:#A3E635;--white:#F8FAFC}
    *{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.65 'Bricolage Grotesque',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
    a{color:inherit}:focus-visible{outline:3px solid var(--lime);outline-offset:3px;border-radius:4px}
    .wrap{max-width:1220px;margin:0 auto;padding:0 32px}
    header.site{position:sticky;top:0;z-index:50;background:rgba(11,15,25,.9);backdrop-filter:blur(16px);border-bottom:1px solid var(--line)}
    header.site .wrap{display:flex;align-items:center;justify-content:space-between;height:76px}
    .brand{display:flex;align-items:center;gap:11px;text-decoration:none;font-weight:800;font-size:19px;letter-spacing:-.035em}
    .brand-mark{width:34px;height:34px;border-radius:10px;background:var(--blue);color:var(--white);display:grid;place-items:center}.brand-mark svg{width:18px;height:18px}
    .serif{font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-weight:400}
    nav.main{display:flex;gap:36px}nav.main a{text-decoration:none;font-size:14px;font-weight:600;color:var(--muted);transition:color .2s}nav.main a:hover,nav.main a[aria-current=page]{color:var(--ink)}
    .btn{display:inline-flex;align-items:center;justify-content:center;padding:10px 16px;border:1px solid var(--lime);border-radius:9px;background:var(--lime);color:var(--paper);font-size:13px;font-weight:650;text-decoration:none}
    main{max-width:1220px;margin:auto;padding:64px 32px 88px}h1{font-size:clamp(48px,6.2vw,76px);line-height:.98;letter-spacing:-.06em;margin:0 0 12px}
    .intro,.muted{color:var(--muted)}.intro{max-width:650px;font-size:18px;line-height:1.7;margin:0}
    .documents{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px;margin-top:36px}
    .card{min-width:0;padding:20px;background:var(--surface);border:1px solid var(--line);border-radius:14px}
    .card h2{margin:12px 0 5px;font-size:1.2rem;line-height:1.3}.card p{margin:0 0 16px;color:var(--muted);overflow-wrap:anywhere}
    .tag{display:inline-block;padding:3px 9px;border-radius:99px;background:#1E3A5F;color:#BFDBFE;font-size:12px;font-weight:700}
    .download{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 14px;border-radius:8px;background:var(--lime);color:var(--paper);font-weight:700;text-decoration:none}
    .empty{padding:18px;border:1px dashed var(--line);border-radius:12px;color:var(--muted)}footer{border-top:1px solid var(--line);color:var(--muted);font-size:14px;padding:20px max(24px,calc((100% - 1156px)/2))}
    @media(max-width:700px){.wrap{padding:0 20px}header.site .wrap{height:68px}nav.main{display:none}main{padding:48px 20px 64px}}
    @media(max-width:480px){.brand{font-size:17px}header.site .btn{padding:9px 11px;font-size:11px}footer{padding:20px 16px}}
  </style>
</head>
<body>
  <header class="site">
    <div class="wrap">
      <a href="/" class="brand" aria-label="StandUp AI Home">
        <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 19 6v5c0 4.5-2.8 7.7-7 10-4.2-2.3-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>
        StandUp <span class="serif" style="color:var(--lime)">AI</span>
      </a>
      <nav class="main" aria-label="Main navigation">
        <a href="/#mission">Our purpose</a>
        <a href="/#news">News</a>
        <a href="/documents" aria-current="page">Documents</a>
        <a href="/#roadmap">Roadmap</a>
        <a href="/#contribute">Get involved</a>
      </nav>
      <a href="/#signup" class="btn">Join Waitlist</a>
    </div>
  </header>
  <main>
    <h1>Documents &amp; resources</h1>
    <p class="intro">Public resources shared by StandUp AI. Select a document to download its PDF.</p>
    <section id="documents" class="documents" aria-live="polite"><p class="empty">Loading documents…</p></section>
  </main>
  <footer>StandUp AI · <a href="mailto:hello@vasko.blog" style="color:var(--blue)">Contact the project</a></footer>
  <script>
    (async()=>{
      const list=document.getElementById('documents');
      try{
        const response=await fetch('/api/documents',{headers:{Accept:'application/json'}});
        if(!response.ok)throw new Error('Documents are temporarily unavailable.');
        const data=await response.json();list.replaceChildren();
        if(!Array.isArray(data.documents)||!data.documents.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='There are no public documents yet.';list.append(empty);return;}
        data.documents.forEach(documentRecord=>{
          if(!documentRecord||typeof documentRecord.id!=='string'||!/^[a-f0-9-]{36}$/.test(documentRecord.id))return;
          const card=document.createElement('article');card.className='card';
          const tag=document.createElement('span');tag.className='tag';tag.textContent='PDF';
          const title=document.createElement('h2');title.textContent=documentRecord.title||documentRecord.name||'Document';
          const description=document.createElement('p');description.textContent=documentRecord.description||'';
          const download=document.createElement('a');download.className='download';download.href='/documents/'+encodeURIComponent(documentRecord.id);download.textContent='Download PDF';
          card.append(tag,title,description,download);list.append(card);
        });
        if(!list.children.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='There are no public documents yet.';list.append(empty);}
      }catch(error){list.replaceChildren();const unavailable=document.createElement('p');unavailable.className='empty';unavailable.textContent=error.message||'Documents are temporarily unavailable.';list.append(unavailable);}
    })();
  </script>
</body>
</html>`;
}
