// src/index.js
import { handleAdminRequest, handleNewsletterUnsubscribe, handlePublicDocuments, handlePublicNews } from './admin.js';
import { authenticateMailRequest, authenticateRequest, authLogoutRedirect, authResponse, clearSessionCookie, handleAuthCallback, loginRedirect, mailLoginRedirect } from './auth.js';
import { getDocument, renderDocument, renderPortal, renderPublicDocumentsPage } from './documents.js';
import { handleMailApi, renderMailPage } from './mail.js';
import { MANAGE_HTML } from './manage.js';
import { readSiteContent } from './site-content.js';

/**
 * StandUp AI — Cloudflare Worker
 * Serves the landing page, news, waitlist, and authenticated team workspace
 * @typedef {Object} Env
 * @property {KVNamespace} KV — KV binding for waitlist and news storage
 * @property {string} [RESEND_API_KEY] — secret used to send welcome emails
 * @property {string} [RESEND_FROM] — verified sender address
 */

// ============================================================
// 1. HTML MARKUP
// ============================================================
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StandUp AI — Know Your Rights. Own Your Voice.</title>
  <meta name="description" content="StandUp AI is a 100% free, youth-led AI platform helping teenagers understand laws, school rules, and civic rights in plain language." />
  <meta name="theme-color" content="#0B0F19" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      color-scheme: dark;
      --paper: #0B0F19;
      --paper-2: #131A2A;
      --ink: #F8FAFC;
      --muted: #94A3B8;
      --line: #263248;
      --accent: #A3E635;
      --green: #3B82F6;
      --white: #F8FAFC;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      background: var(--paper);
      color: var(--ink);
      font-family: 'Bricolage Grotesque', system-ui, sans-serif;
      font-size: 17px;
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
    }
    ::selection { background: var(--accent); color: var(--paper); }
    a { color: inherit; }
    :focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; border-radius: 4px; }

    .wrap { max-width: 1220px; margin: 0 auto; padding: 0 32px; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; }
    .serif { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-weight: 400; }

    /* Header */
    header.site {
      position: sticky; top: 0; z-index: 50;
      background: rgba(11, 15, 25, .9);
      backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--line);
    }
    header.site .wrap { display: flex; align-items: center; justify-content: space-between; height: 76px; }
    .brand { display: flex; align-items: center; gap: 11px; text-decoration: none; font-weight: 800; font-size: 19px; letter-spacing: -.035em; }
    .brand-mark { width: 34px; height: 34px; border-radius: 10px; background: var(--green); color: var(--white); display: grid; place-items: center; }
    .brand-mark svg { width: 18px; height: 18px; }
    nav.main { display: flex; gap: 36px; }
    nav.main a { text-decoration: none; font-size: 14px; font-weight: 600; color: var(--muted); transition: color .2s; }
    nav.main a:hover { color: var(--ink); }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 12px 20px; border-radius: 9px; border: 1px solid var(--accent);
      background: var(--accent); color: var(--paper);
      font: inherit; font-size: 14px; font-weight: 650; text-decoration: none; cursor: pointer;
      transition: transform .2s, background .2s, color .2s, border-color .2s, box-shadow .2s;
    }
    .btn:hover { background: #B7F45B; border-color: #B7F45B; color: var(--paper); box-shadow: 0 6px 20px rgba(163, 230, 53, .16); }
    .btn:active { transform: scale(.98); }
    .btn:disabled { opacity: .6; cursor: wait; }
    .btn.sm { padding: 10px 16px; font-size: 13px; }
    .btn.light { background: var(--accent); color: var(--paper); border-color: var(--accent); }
    .btn.light:hover { background: #B7F45B; border-color: #B7F45B; color: var(--paper); }
    .btn.outline-light { background: transparent; color: var(--white); border-color: rgba(248, 250, 252, .4); }
    .btn.outline-light:hover { background: var(--accent); color: var(--paper); border-color: var(--accent); }
    .reveal { transition: opacity .7s ease, translate .7s cubic-bezier(.2, .7, .2, 1); }
    .motion-ready .reveal:not(.is-visible) { opacity: 0; translate: 0 20px; }

    /* Hero */
    .hero {
      padding: 92px 0 104px;
      background: radial-gradient(ellipse at 82% 18%, rgba(59, 130, 246, .18), transparent 38%);
    }
    .hero-grid { display: grid; grid-template-columns: 1.12fr .88fr; gap: 64px; align-items: center; }
    .tag {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 8px 13px; border: 1px solid var(--line); border-radius: 7px;
      background: rgba(19, 26, 42, .82); color: var(--muted);
    }
    .tag i { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); display: block; animation: status-pulse 2.8s ease-in-out infinite; }
    h1 {
      margin: 26px 0 0;
      max-width: 680px;
      font-size: clamp(58px, 6.2vw, 88px);
      line-height: .94; letter-spacing: -.065em; font-weight: 700;
    }
    h1 .serif { color: var(--green); letter-spacing: -.025em; font-weight: 400; }
    .lead { margin: 26px 0 0; max-width: 530px; font-size: 18px; line-height: 1.7; color: var(--muted); }

    .signup { margin-top: 32px; max-width: 540px; }
    .signup-row {
      display: flex; gap: 8px; padding: 6px;
      background: var(--paper-2); border: 1px solid var(--line); border-radius: 11px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, .24);
    }
    .signup input {
      flex: 1; min-width: 0; border: 0; background: transparent; outline: none;
      padding: 0 14px; font: inherit; font-size: 14px; color: var(--ink);
    }
    .signup input::placeholder { color: #71819A; }
    .signup-row:focus-within { box-shadow: 0 0 0 4px rgba(59, 130, 246, .16); border-color: var(--green); }
    .signup .note { margin: 12px 4px 0; font-size: 12px; color: var(--muted); }
    #formMessage { margin: 10px 4px 0; font-size: 13px; font-weight: 600; min-height: 1.2em; }
    #formMessage.ok { color: var(--accent); }
    #formMessage.err { color: #FDA4AF; }
    #formMessage.warn { color: #FCD34D; }
    .form-trap { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }

    /* Demo card */
    .demo {
      background: var(--paper-2); border: 1px solid rgba(148, 163, 184, .16); border-radius: 16px;
      box-shadow: 0 28px 70px rgba(0, 0, 0, .38), 0 3px 10px rgba(0, 0, 0, .2);
      overflow: hidden; transform: rotate(.6deg); animation: demo-float 8s ease-in-out infinite;
    }
    .demo-bar { display: flex; justify-content: space-between; align-items: center; padding: 13px 18px; border-bottom: 1px solid var(--line); background: #101728; }
    .demo-body { padding: 22px 22px 20px; }
    .bubble { background: #0F1625; border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; font-size: 14px; line-height: 1.55; }
    .demo h4 { margin: 22px 0 9px; color: var(--green); font-size: 13px; letter-spacing: .01em; font-weight: 700; }
    .demo ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }
    .demo li { display: grid; grid-template-columns: 24px 1fr; gap: 8px; font-size: 13px; line-height: 1.5; }
    .demo li b { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--accent); padding-top: 3px; }
    .demo-foot { padding: 12px 18px; border-top: 1px solid var(--line); color: var(--muted); font-size: 11px; }

    /* Strip */
    .strip { background: var(--green); color: var(--paper); }
    .strip .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px 32px; padding-top: 17px; padding-bottom: 17px; }
    .strip span { font-size: 12px; letter-spacing: .015em; }
    .strip span::before { content: "•"; color: var(--paper); margin-right: 10px; font-size: 15px; vertical-align: -1px; }

    /* Sections */
    section { padding: 104px 0; }
    #mission { padding-bottom: 52px; }
    #news { padding-top: 52px; }
    .eyebrow { color: var(--accent); }
    h2 {
      margin: 14px 0 0; max-width: 780px;
      font-size: clamp(36px, 4.4vw, 58px); line-height: 1.04; letter-spacing: -.05em; font-weight: 700;
    }
    h2 .serif { color: var(--green); font-weight: 400; letter-spacing: -.015em; }

    /* Mission rows */
    .rows { margin-top: 52px; border-top: 1px solid var(--ink); }
    .row { display: grid; grid-template-columns: 72px 1fr 1.15fr; gap: 32px; padding: 30px 0; border-bottom: 1px solid var(--line); align-items: start; }
    .row .num { color: var(--accent); padding-top: 5px; }
    .row h3 { margin: 0; font-size: 25px; line-height: 1.2; letter-spacing: -.035em; font-weight: 700; }
    .row p { margin: 0; color: var(--muted); }

    .news-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 42px; }
    .news-card { overflow: hidden; border: 1px solid var(--line); border-radius: 13px; background: var(--paper-2); transition: transform .25s, box-shadow .25s; }
    .news-card:hover { transform: translateY(-4px); box-shadow: 0 16px 36px rgba(0,0,0,.32); }
    .news-card img { display: block; width: 100%; aspect-ratio: 16/10; object-fit: cover; background: var(--paper-2); }
    .news-copy { padding: 20px; }
    .news-date { color: var(--accent); font: 10px 'JetBrains Mono', monospace; letter-spacing: .1em; text-transform: uppercase; }
    .news-card h3 { margin: 10px 0 8px; font-size: 20px; line-height: 1.2; letter-spacing: -.03em; }
    .news-card p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.65; }
    .news-body { margin-top: 12px !important; color: var(--ink) !important; }
    .news-body summary { color: var(--green); font-size: 13px; font-weight: 700; cursor: pointer; }
    .news-body p { margin-top: 10px; color: var(--ink); white-space: pre-line; }
    .news-body a { display: block; margin-top: 8px; color: var(--green); font-size: 13px; font-weight: 650; }
    .news-empty { color: var(--muted); }

    /* Roadmap table */
    .roadmap { margin-top: 42px; overflow-x: auto; border: 1px solid var(--line); border-radius: 13px; background: var(--paper-2); padding: 4px 20px; }
    .roadmap table { width: 100%; border-collapse: collapse; font-size: 15px; }
    .roadmap th, .roadmap td { padding: 17px 16px; text-align: left; border-bottom: 1px solid var(--line); }
    .roadmap th { font-weight: 600; color: var(--muted); font-size: 10px; text-transform: uppercase; letter-spacing: .12em; }
    .roadmap tr:last-child td { border-bottom: 0; }
    .roadmap .q { font-family: 'JetBrains Mono', monospace; font-weight: 500; color: var(--green); white-space: nowrap; font-size: 12px; }
    .roadmap .phase { font-weight: 650; }
    .roadmap .desc { color: var(--muted); max-width: 50ch; font-size: 13px; line-height: 1.6; }
    .roadmap .status { display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px; border-radius: 5px; font-size: 10px; font-weight: 700; white-space: nowrap; letter-spacing: .04em; text-transform: uppercase; }
    .roadmap .status.now { background: rgba(59, 130, 246, .14); color: #BFDBFE; border: 1px solid rgba(59, 130, 246, .34); }
    .roadmap .status.next { background: rgba(163, 230, 53, .08); color: var(--muted); border: 1px solid var(--line); }

    /* Contribute CTA */
    .cta-band {
      border-radius: 16px; background: var(--paper-2); color: var(--white); border: 1px solid rgba(59, 130, 246, .32);
      padding: 72px 40px; text-align: center; position: relative; overflow: hidden;
    }
    .cta-band::before {
      content: ""; position: absolute; inset: 0;
      background: radial-gradient(ellipse 70% 65% at 50% 0%, rgba(163, 230, 53, .12), transparent);
      pointer-events: none;
    }
    .cta-band h2 { max-width: 720px; margin: 0 auto 16px; }
    .cta-band h2 .serif { color: var(--accent); }
    .cta-band p { max-width: 560px; margin: 0 auto 32px; color: rgba(248, 250, 252, .78); }
    .cta-band .btn-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }

    /* Footer */
    footer.site { padding: 42px 0; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; }
    footer.site .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 24px; align-items: center; }
    footer.site a { color: var(--accent); text-decoration: none; border-bottom: 1px solid transparent; transition: border-color .2s; }
    footer.site a:hover { border-color: var(--accent); }
    .disclaimer { max-width: 560px; color: var(--muted); font-size: 12px; line-height: 1.7; }
    .disclaimer strong { color: var(--ink); }

    @keyframes status-pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(163, 230, 53, .3); }
      50% { box-shadow: 0 0 0 5px rgba(163, 230, 53, 0); }
    }
    @keyframes demo-float {
      0%, 100% { transform: rotate(.6deg) translateY(0); }
      50% { transform: rotate(.2deg) translateY(-6px); }
    }

    /* Responsive */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
      .demo { animation: none; transform: none; }
      .reveal, .motion-ready .reveal:not(.is-visible) { opacity: 1; translate: none; transition: none; }
    }
    @media (max-width: 900px) {
      .hero { padding: 72px 0 80px; }
      .hero-grid { grid-template-columns: 1fr; gap: 40px; }
      .demo { animation: none; transform: none; }
      .row { grid-template-columns: 54px 1fr; gap: 8px 22px; }
      .row .num { grid-row: span 2; }
      .news-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 700px) {
      .wrap { padding: 0 20px; }
      header.site .wrap { height: 68px; }
      nav.main { display: none; }
      .hero { padding: 62px 0 70px; }
      .hero-grid { gap: 34px; }
      h1 { font-size: clamp(52px, 13vw, 76px); }
      .lead { font-size: 16px; }
      section { padding: 76px 0; }
      #mission { padding-bottom: 32px; }
      #news { padding-top: 32px; }
      .row { grid-template-columns: 42px 1fr; gap: 8px 16px; padding: 24px 0; }
      .row h3 { font-size: 21px; }
      .row p { grid-column: 2; font-size: 14px; }
      .news-grid { grid-template-columns: 1fr; }
      .strip .wrap { justify-content: flex-start; gap: 8px 20px; }
      .roadmap { padding: 4px 10px; }
      .roadmap th, .roadmap td { padding: 14px 10px; }
      .roadmap th:nth-child(3), .roadmap td:nth-child(3) { display: none; }
      .cta-band { padding: 54px 22px; }
    }
    @media (max-width: 480px) {
      .brand { font-size: 17px; }
      header.site .btn { padding: 9px 11px; font-size: 11px; }
      .tag { padding: 7px 9px; }
      .tag .mono { font-size: 9px; letter-spacing: .08em; }
      .signup-row { flex-direction: column; padding: 8px; }
      .signup input { min-height: 44px; }
      .signup-row .btn { width: 100%; }
      .demo-body { padding: 18px; }
      .roadmap { padding: 4px 6px; }
      .roadmap th, .roadmap td { padding: 12px 7px; font-size: 12px; }
    }
  </style>
</head>
<body>
  <header class="site">
    <div class="wrap">
      <a href="#" class="brand" aria-label="StandUp AI Home">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 19 6v5c0 4.5-2.8 7.7-7 10-4.2-2.3-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>
        </span>
        StandUp <span class="serif" style="color:var(--accent)">AI</span>
      </a>
      <nav class="main" aria-label="Main navigation">
        <a href="#mission">Our purpose</a>
        <a href="#news">News</a>
        <a href="/documents">Documents</a>
        <a href="#roadmap">Roadmap</a>
        <a href="#contribute">Get involved</a>
      </nav>
      <a href="#signup" class="btn sm">Join Waitlist</a>
    </div>
  </header>

  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero-grid reveal">
      <div>
        <div class="tag" aria-label="Status"><i></i><span class="mono">100% Free · Youth-Led · Launching 2027</span></div>
        <h1 id="hero-title"><span id="heroTitleFirst">Know your rights.</span><br><span class="serif" id="heroTitleSecond">Own your voice.</span></h1>
        <p class="lead" id="heroLead">Young people face rules at school, at work and online—but those rules are hard to understand. StandUp AI turns them into clear, practical guidance, so you know your rights and what you can do next.</p>

        <form id="signup" class="signup" action="/api/waitlist" method="POST">
          <div class="signup-row">
            <input type="email" id="emailInput" name="email" required placeholder="Enter your email for early access…" autocomplete="email" aria-label="Email address">
            <button type="submit" class="btn light sm" id="submitBtn">Get Early Access</button>
          </div>
          <div class="form-trap" aria-hidden="true">
            <label for="website">Leave this field empty</label>
            <input id="website" type="text" name="_hp" tabindex="-1" autocomplete="off">
          </div>
          <p class="note">One welcome email, then only important early-access updates. Always free.</p>
          <p id="formMessage" aria-live="polite"></p>
        </form>
      </div>

      <figure class="demo reveal" aria-label="Rights Decoder example output">
        <div class="demo-bar">
          <div style="display:flex;gap:6px;">
            <span style="width:12px;height:12px;border-radius:50%;background:#3B82F6;"></span>
            <span style="width:12px;height:12px;border-radius:50%;background:#A3E635;"></span>
            <span style="width:12px;height:12px;border-radius:50%;background:#94A3B8;"></span>
          </div>
          <span class="mono" style="color:var(--muted);font-size:11px;">rights-decoder v0.1</span>
        </div>
        <div class="demo-body">
          <div class="bubble">"My first-job manager changed next week's shift after posting it. Is that allowed?"</div>
          <h4>Your Rights (Plain English)</h4>
          <ul>
            <li><b>1.</b> Scheduling rules depend on where you work and your age.</li>
            <li><b>2.</b> Your workplace may have a policy for changing posted shifts.</li>
            <li><b>3.</b> Check local labor rules before assuming what your employer can do.</li>
          </ul>
          <h4>Next Steps</h4>
          <ul>
            <li><b>✓</b> Save a copy of the original and updated schedules.</li>
            <li><b>✓</b> Ask your manager which scheduling policy applies.</li>
            <li><b>✓</b> If you're under 18, talk it through with a trusted adult or local worker-support service.</li>
          </ul>
          <div class="demo-foot">Demo output · Not legal advice · <a href="#mission" style="color:var(--accent);">Safety &amp; sources</a></div>
        </div>
      </figure>
    </div>
  </section>

  <div class="strip" aria-label="Key facts">
    <div class="wrap">
      <span>Non-profit &amp; youth-led</span>
      <span>Verified legal sources only</span>
      <span>Zero data monetisation</span>
      <span>Open-source safety core</span>
    </div>
  </div>

  <section id="mission" aria-labelledby="mission-title">
    <div class="wrap">
      <p class="eyebrow mono">Why we exist</p>
      <h2 id="mission-title">Understand the rules that shape your life. <span class="serif">Know your rights. Decide what to do next.</span></h2>

      <div class="rows">
        <div class="row reveal">
          <div class="num mono">01</div>
          <h3 id="missionRow1Title">No more legal jargon</h3>
          <p id="missionRow1Body">School rulebooks, first job contracts, and platform terms are written to confuse. We translate them into clear, actionable facts you can actually use.</p>
        </div>
        <div class="row reveal">
          <div class="num mono">02</div>
          <h3 id="missionRow2Title">Safe &amp; grounded AI</h3>
          <p id="missionRow2Body">Strict safety guardrails and verified legal sources before launch — never guessing when your rights are on the line. Human review on every high-stakes answer.</p>
        </div>
        <div class="row reveal">
          <div class="num mono">03</div>
          <h3 id="missionRow3Title">Real civic impact</h3>
          <p id="missionRow3Body">Beyond knowing your rights, we help student councils and youth organizers draft petitions, proposals, and community campaigns that get results.</p>
        </div>
      </div>
    </div>
  </section>

  <section id="news" aria-labelledby="news-title">
    <div class="wrap">
      <p class="eyebrow mono">From StandUp AI</p>
      <h2 id="news-title">News &amp; <span class="serif">updates</span></h2>
      <div id="newsGrid" class="news-grid" aria-live="polite">
        <p class="news-empty">The latest updates will appear here.</p>
      </div>
    </div>
  </section>

  <section id="roadmap" aria-labelledby="roadmap-title">
    <div class="wrap">
      <p class="eyebrow mono">Execution plan</p>
      <h2 id="roadmap-title">2027 Roadmap</h2>
      <p id="roadmapIntro" style="margin-top:16px;max-width:600px;color:var(--muted);">We are in pre-launch — assembling our youth team, advisory mentors, and safety framework. Dates are targets, not promises.</p>

      <div class="roadmap reveal">
        <table>
          <thead>
            <tr><th>Quarter</th><th>Phase</th><th>Milestone</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr>
              <td class="q">Q1 2027</td>
              <td class="phase">Community &amp; Foundation</td>
              <td class="desc">500 waitlist members. Onboard teen contributors (dev, design, research). Partner with legal &amp; youth-rights mentors to design safety standards.</td>
              <td><span class="status now">In Progress</span></td>
            </tr>
            <tr>
              <td class="q">Q2 2027</td>
              <td class="phase">Closed Alpha</td>
              <td class="desc">Rights Decoder v1 live for 100 testers. Focus: school rules, digital privacy, youth labor basics. Accuracy reviewed by legal advisors.</td>
              <td><span class="status next">Planned</span></td>
            </tr>
            <tr>
              <td class="q">Q3 2027</td>
              <td class="phase">Public Beta</td>
              <td class="desc">StandUp Simulator &amp; Civic Toolkit released. Interactive roleplay training + templates for student councils, petitions, local volunteering.</td>
              <td><span class="status next">Planned</span></td>
            </tr>
            <tr>
              <td class="q">Q4 2027</td>
              <td class="phase">Global Launch</td>
              <td class="desc">Full free release. Multi-region youth rights guides. Partnerships with schools, student unions, NGOs.</td>
              <td><span class="status next">Planned</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section id="contribute" aria-labelledby="contribute-title">
    <div class="wrap">
      <div class="cta-band reveal">
        <p class="eyebrow mono">Join the build</p>
        <h2 id="contribute-title">Are you a teenager who wants to build this?</h2>
        <p id="contributeBody">We're looking for teen developers, UI/UX designers, researchers, and content creators to shape StandUp AI from day one. Mentors &amp; NGOs welcome too.</p>
        <div class="btn-row">
          <a href="mailto:hello@vasko.blog?subject=StandUp%20AI%20-%20Teen%20Contributor" class="btn light">Apply as Teen Contributor</a>
          <a href="mailto:hello@vasko.blog?subject=StandUp%20AI%20-%20Mentor%20%2F%20NGO%20Partnership" class="btn outline-light">Partner as Mentor / NGO</a>
        </div>
      </div>
    </div>
  </section>

  <footer class="site" role="contentinfo">
    <div class="wrap">
      <p>StandUp AI · Built on <a href="https://vasko.blog" target="_blank" rel="noopener">vasko.blog</a></p>
      <p class="disclaimer"><strong>Disclaimer:</strong> StandUp AI provides educational and civic information only and does not constitute formal legal advice. Always consult a parent, trusted adult, or qualified legal professional for serious legal matters.</p>
      <a href="/documents">Public documents</a>
      <p>© 2026–2027 StandUp AI. 100% Free &amp; Youth-Led.</p>
    </div>
  </footer>

  <script>
    (function () {
      const form = document.getElementById('signup');
      const input = document.getElementById('emailInput');
      const btn = document.getElementById('submitBtn');
      const msg = document.getElementById('formMessage');
      const honeypot = form.querySelector('[name="_hp"]');
      const newsGrid = document.getElementById('newsGrid');

      fetch('/api/news').then(response => {
        if (!response.ok) throw new Error('Could not load updates');
        return response.json();
      }).then(({ posts }) => {
        newsGrid.replaceChildren();
        if (!posts.length) {
          const empty = document.createElement('p');
          empty.className = 'news-empty';
          empty.textContent = 'New updates will be shared here soon.';
          newsGrid.append(empty);
          return;
        }
        posts.forEach(post => {
          const card = document.createElement('article');
          card.className = 'news-card reveal is-visible';
          if (post.imageId) {
            const image = document.createElement('img');
            image.src = '/news-media/' + encodeURIComponent(post.imageId);
            image.alt = '';
            image.loading = 'lazy';
            card.append(image);
          }
          const copy = document.createElement('div');
          copy.className = 'news-copy';
          const date = document.createElement('div');
          date.className = 'news-date';
          date.textContent = new Date(post.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
          const title = document.createElement('h3');
          title.textContent = post.title;
          const summary = document.createElement('p');
          summary.textContent = post.summary;
          const story = document.createElement('details');
          story.className = 'news-body';
          const readMore = document.createElement('summary');
          readMore.textContent = 'Read more';
          story.addEventListener('toggle', () => { readMore.textContent = story.open ? 'Read less' : 'Read more'; });
          const body = document.createElement('p');
          body.textContent = post.body;
          story.append(readMore, body);
          (post.documents || []).forEach(attachment => {
            const link = document.createElement('a');
            link.href = '/news-documents/' + encodeURIComponent(attachment.id);
            link.textContent = 'Download ' + attachment.name;
            link.setAttribute('download', attachment.name);
            story.append(link);
          });
          copy.append(date, title, summary, story);
          card.append(copy);
          newsGrid.append(card);
        });
      }).catch(() => {
        newsGrid.replaceChildren();
        const unavailable = document.createElement('p');
        unavailable.className = 'news-empty';
        unavailable.textContent = 'Updates are temporarily unavailable.';
        newsGrid.append(unavailable);
      });

      fetch('/api/site-content', { cache: 'no-store' }).then(response => {
        if (!response.ok) throw new Error('Could not load site content');
        return response.json();
      }).then(({ content }) => {
        document.getElementById('heroTitleFirst').textContent = content.heroTitleFirst;
        document.getElementById('heroTitleSecond').textContent = content.heroTitleSecond;
        document.getElementById('heroLead').textContent = content.heroLead;
        document.getElementById('mission-title').textContent = content.missionTitle;
        content.missionRows.forEach((entry, index) => {
          document.getElementById('missionRow' + (index + 1) + 'Title').textContent = entry.title;
          document.getElementById('missionRow' + (index + 1) + 'Body').textContent = entry.body;
        });
        document.getElementById('roadmapIntro').textContent = content.roadmapIntro;
        document.getElementById('contribute-title').textContent = content.contributeTitle;
        document.getElementById('contributeBody').textContent = content.contributeBody;
        document.querySelectorAll('.roadmap tbody tr').forEach((row, index) => {
          const entry = content.roadmap[index];
          if (!entry) return;
          row.querySelector('.phase').textContent = entry.phase;
          row.querySelector('.desc').textContent = entry.milestone;
          const status = row.querySelector('.status');
          status.textContent = entry.status;
          status.className = 'status ' + (entry.status === 'In Progress' ? 'now' : 'next');
        });
      }).catch(error => console.error(error));

      const revealItems = document.querySelectorAll('.reveal');
      if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.documentElement.classList.add('motion-ready');
        const observer = new IntersectionObserver((entries, currentObserver) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              currentObserver.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });
        revealItems.forEach(item => observer.observe(item));
      } else {
        revealItems.forEach(item => item.classList.add('is-visible'));
      }

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = input.value.trim();
        if (!email) return;

        btn.disabled = true;
        btn.textContent = 'Adding…';
        msg.textContent = '';
        msg.className = '';

        try {
          const res = await fetch('/api/waitlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, _hp: honeypot.value })
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.ok) {
            if (data.emailSent) {
              msg.textContent = "You're on the list! A welcome email is on its way.";
              msg.className = 'ok';
              input.value = '';
            } else if (data.emailAlreadySent) {
              msg.textContent = "You're already on the list. Your welcome email has already been sent.";
              msg.className = 'ok';
              input.value = '';
            } else if (data.alreadyRegistered) {
              msg.textContent = "Your signup is saved, but we couldn't send the welcome email. Check the address or try again shortly.";
              msg.className = 'warn';
            } else {
              msg.textContent = "Your signup is saved, but we couldn't send the welcome email. Check the address or try again shortly.";
              msg.className = 'warn';
            }
          } else {
            msg.textContent = data.error || 'Something went wrong. Try again or email us directly.';
            msg.className = 'err';
          }
        } catch {
          msg.textContent = 'Network error. Check your connection and try again.';
          msg.className = 'err';
        } finally {
          btn.disabled = false;
          btn.textContent = 'Get Early Access';
        }
      });
    })();
  </script>
</body>
</html>`;

// ============================================================
// 2. WORKER ENTRY POINT
// ============================================================

/** @type {ExportedHandler<Env>} */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // ---- CORS preflight ----
    if (request.method === 'OPTIONS') {
      return corsResponse();
    }

    if (url.pathname === '/admin' && request.method === 'GET') {
      return new Response(null, { status: 302, headers: { Location: '/in/manage', 'Cache-Control': 'no-store' } });
    }

    if (url.pathname === '/auth/callback' && request.method === 'GET') {
      return handleAuthCallback(request);
    }

    if (url.pathname.startsWith('/mail/api/')) {
      if (request.method !== 'POST') {
        return json({ error: 'Method not allowed' }, 405);
      }
      if (request.headers.get('Origin') !== url.origin) {
        return json({ error: 'Invalid request origin' }, 403);
      }
      const auth = await authenticateMailRequest(request);
      if (auth.status !== 'authorized') {
        const status = auth.status === 'unavailable' ? 503 : auth.status === 'forbidden' ? 403 : 401;
        const error = status === 401 ? 'Authentication required' : status === 403 ? 'Mail access is not available for this account' : 'Authentication is temporarily unavailable';
        return json({ error }, status);
      }
      return handleMailApi(request, auth.user);
    }

    if (url.pathname === '/mail' && (request.method === 'GET' || request.method === 'HEAD')) {
      const auth = await authenticateMailRequest(request);
      if (auth.status === 'unauthenticated') return mailLoginRedirect();
      if (auth.status === 'unavailable') {
        return authResponse('Authentication is temporarily unavailable. Please try again shortly.', 503);
      }
      if (auth.status !== 'authorized') {
        return authResponse('This account does not have access to StandUp staff email.', 403);
      }
      return new Response(request.method === 'HEAD' ? null : renderMailPage(auth.user?.email || ''), {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'Referrer-Policy': 'no-referrer',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        },
      });
    }

    if (url.pathname === '/mail' && request.method !== 'GET' && request.method !== 'HEAD') {
      return json({ error: 'Method not allowed' }, 405);
    }

    if (url.pathname === '/in/login' && request.method === 'GET') {
      return loginRedirect();
    }

    if (url.pathname === '/in/logout' && request.method === 'POST') {
      if (request.headers.get('Origin') !== 'https://standup.vasko.blog') {
        return authResponse('Invalid sign-out request.', 403);
      }
      return new Response(null, {
        status: 303,
        headers: {
          Location: authLogoutRedirect(),
          'Set-Cookie': clearSessionCookie(),
          'Cache-Control': 'no-store',
          'Referrer-Policy': 'no-referrer',
        },
      });
    }

    if (url.pathname.startsWith('/in/api/admin/')) {
      if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) {
        return new Response(JSON.stringify({ error: 'Invalid request origin' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      }
      const auth = await authenticateRequest(request);
      if (auth.status !== 'authorized') {
        const status = auth.status === 'unavailable' ? 503 : auth.status === 'forbidden' ? 403 : 401;
        const error = status === 401 ? 'Authentication required' : status === 403 ? 'Owner or manager access required' : 'Authentication is temporarily unavailable';
        return new Response(JSON.stringify({ error }), {
          status,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      }
      return handleAdminRequest(request, env, auth.user);
    }

    if (url.pathname.startsWith('/api/admin/')) {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    const internalPath = url.pathname.replace(/\/+$/, '') || '/';
    if ((internalPath === '/in' || internalPath.startsWith('/in/')) &&
        (request.method === 'GET' || request.method === 'HEAD')) {
      const auth = await authenticateRequest(request);
      if (auth.status === 'unauthenticated') return loginRedirect(true);
      if (auth.status === 'unavailable') {
        return authResponse('Authentication is temporarily unavailable. Please try again shortly.', 503);
      }
      if (auth.status !== 'authorized') {
        return new Response('Access to this project is not available for this account.', {
          status: 403,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      const document = getDocument(internalPath);
      const body = internalPath === '/in'
        ? renderPortal()
        : internalPath === '/in/manage'
          ? MANAGE_HTML
        : document
          ? renderDocument(document)
          : '<!doctype html><html lang="en"><title>Not found</title><h1>Not found</h1>';
      const status = internalPath === '/in' || internalPath === '/in/manage' || document ? 200 : 404;
      return new Response(request.method === 'HEAD' ? null : body, {
        status,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        },
      });
    }

    if (url.pathname === '/api/site-content' && request.method === 'GET') {
      try {
        return Response.json({ content: await readSiteContent(env) }, {
          headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
        });
      } catch (error) {
        console.error('Could not read site content:', error);
        return json({ error: 'Site content is temporarily unavailable' }, 503);
      }
    }

    if (url.pathname === '/newsletter/unsubscribe') {
      return handleNewsletterUnsubscribe(request, env);
    }

    if (url.pathname === '/documents' && (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(request.method === 'HEAD' ? null : renderPublicDocumentsPage(), {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=60',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        },
      });
    }

    if (url.pathname === '/api/documents' || url.pathname.startsWith('/documents/')) {
      return handlePublicDocuments(request, env);
    }

    if (url.pathname === '/api/news' || url.pathname.startsWith('/news-media/') || url.pathname.startsWith('/news-documents/')) {
      return handlePublicNews(request, env);
    }

    // ---- API: Waitlist ----
    if (request.method === 'POST' && url.pathname === '/api/waitlist') {
      return handleWaitlist(request, env);
    }

    // ---- Static HTML (GET / HEAD) ----
    if (request.method === 'GET' || request.method === 'HEAD') {
      return new Response(HTML, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    // ---- 405 for everything else ----
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders() });
  },
};

// ============================================================
// 3. HELPERS
// ============================================================

/**
 * @param {Request} request
 * @param {Env} env
 */
async function handleWaitlist(request, env) {
  if (!env.KV) {
    return json({ error: 'Waitlist is temporarily unavailable' }, 503);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const email = (payload?.email ?? '').toString().trim().toLowerCase();

  // Basic RFC-ish validation
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Invalid email address' }, 400);
  }

  // Honeypot / bot check (optional — ако добавиш скрито поле в формата)
  if (payload?._hp) {
    return json({ ok: true }); // silent drop
  }

  const key = `wl:${email}`;
  const welcomeKey = `wl:welcome:${email}`;
  let alreadyRegistered = false;
  let emailAlreadySent = false;

  try {
    const existing = await env.KV.get(key);
    alreadyRegistered = Boolean(existing);
    if (!existing) {
      const createdAt = new Date().toISOString();
      await env.KV.put(key, createdAt, { metadata: { createdAt, newsletterUnsubscribed: false } });
    }
    emailAlreadySent = Boolean(await env.KV.get(welcomeKey));
  } catch (e) {
    console.error('KV waitlist operation failed:', e);
    return json({ error: 'Unable to save signup right now' }, 503);
  }

  if (emailAlreadySent) {
    return json({ ok: true, alreadyRegistered, emailAlreadySent: true });
  }

  const emailSent = await sendWelcomeEmail(email, env);
  if (emailSent) {
    try {
      await env.KV.put(welcomeKey, new Date().toISOString());
    } catch (e) {
      console.error('Could not record welcome email status:', e);
    }
  }

  return json({ ok: true, alreadyRegistered, emailSent });
}

async function sendWelcomeEmail(email, env) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) {
    console.error('Welcome email is not configured');
    return false;
  }

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#0B0F19;color:#F8FAFC;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0B0F19;padding:40px 16px;">
      <tr><td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#131A2A;border:1px solid #263248;border-radius:16px;overflow:hidden;">
          <tr><td style="padding:28px 36px;border-bottom:1px solid #263248;">
            <span style="display:inline-block;background:#3B82F6;color:#F8FAFC;padding:9px 11px;border-radius:8px;font-size:13px;font-weight:bold;letter-spacing:1px;">S</span>
            <span style="margin-left:9px;font-size:15px;font-weight:bold;letter-spacing:-.3px;">StandUp <span style="color:#A3E635;font-family:Georgia,serif;font-style:italic;">AI</span></span>
          </td></tr>
          <tr><td style="padding:42px 36px 18px;">
            <p style="margin:0 0 16px;color:#A3E635;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">YOU'RE ON THE LIST</p>
            <h1 style="margin:0;color:#F8FAFC;font-family:Georgia,'Times New Roman',serif;font-size:42px;font-weight:normal;line-height:1.08;letter-spacing:-1px;">Thanks for<br><em style="color:#3B82F6;">standing up.</em></h1>
            <p style="margin:22px 0 0;color:#94A3B8;font-size:16px;line-height:1.7;">You just joined a youth-led effort to make laws, school policies, and digital rights easier to understand. We're glad you're here.</p>
          </td></tr>
          <tr><td style="padding:12px 36px 34px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0B0F19;border:1px solid #263248;border-radius:11px;">
              <tr><td style="padding:20px 22px;">
                <p style="margin:0 0 10px;color:#F8FAFC;font-size:14px;font-weight:bold;">Why StandUp AI exists</p>
                <p style="margin:0;color:#94A3B8;font-size:14px;line-height:1.7;">Young people face rules at school, at work and online. We make those rules easier to understand, so you can know your rights and decide what to do next.</p>
              </td></tr>
            </table>
            <p style="margin:26px 0 0;"><a href="https://standup.vasko.blog/#mission" style="display:inline-block;padding:13px 18px;background:#A3E635;color:#0B0F19;border-radius:8px;text-decoration:none;font-size:14px;font-weight:bold;">See what we're building&nbsp; →</a></p>
          </td></tr>
          <tr><td style="padding:22px 36px;background:#0B0F19;color:#94A3B8;font-size:12px;line-height:1.7;">
            <strong style="color:#F8FAFC;">StandUp AI</strong> · Free, youth-led, and built for informed action.<br>
            You received this because you joined the early-access waitlist.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  const text = `Thanks for standing up.\n\nYou joined the StandUp AI early-access list. We're a youth-led effort making laws, school policies, and digital rights easier to understand.\n\nYoung people face rules at school, at work and online. We make those rules easier to understand, so you can know your rights and decide what to do next. We'll email when early access opens—no noise in the meantime.\n\nLearn about our purpose: https://standup.vasko.blog/#mission\n\nStandUp AI · Free, youth-led, and built for informed action.\nYou received this because you joined the early-access waitlist.`;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.RESEND_FROM,
        to: [email],
        subject: "Welcome to StandUp AI — you're on the list",
        html,
        text,
      }),
    });

    if (!response.ok) {
      const details = (await response.text()).slice(0, 500);
      console.error('Resend email request failed:', response.status, details);
      return false;
    }
    return true;
  } catch (e) {
    console.error('Resend email request failed:', e);
    return false;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...corsHeaders(),
    },
  });
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function corsResponse() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}
