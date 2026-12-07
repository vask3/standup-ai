// src/index.js
/**
 * StandUp AI — Cloudflare Worker
 * Serves the marketing page + waitlist API (KV backed)
 * @typedef {Object} Env
 * @property {KVNamespace} [WAITLIST] — optional KV binding for email storage
 */

// ============================================================
// 1. HTML MARKUP (всичко от предния отговор — пълния низ)
// ============================================================
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StandUp AI — Know Your Rights. Own Your Voice.</title>
  <meta name="description" content="StandUp AI is a 100% free, youth-led AI platform helping teenagers understand laws, school rules, and civic rights in plain language." />
  <meta name="theme-color" content="#F3EFE6" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --paper: #F3EFE6;
      --paper-2: #EAE4D6;
      --ink: #141414;
      --muted: #5B574D;
      --line: #D6CFBE;
      --accent: #FF4A1C;
      --white: #FFFDF8;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      background: var(--paper);
      color: var(--ink);
      font-family: 'Bricolage Grotesque', system-ui, sans-serif;
      font-size: 17px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    ::selection { background: var(--accent); color: #fff; }
    a { color: inherit; }
    :focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; border-radius: 4px; }

    .wrap { max-width: 1160px; margin: 0 auto; padding: 0 24px; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; }
    .serif { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-weight: 400; }

    /* Header */
    header.site {
      position: sticky; top: 0; z-index: 50;
      background: rgba(243, 239, 230, .88);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    header.site .wrap { display: flex; align-items: center; justify-content: space-between; height: 68px; }
    .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; font-weight: 800; font-size: 20px; letter-spacing: -.02em; }
    .brand-mark { width: 30px; height: 30px; border-radius: 8px; background: var(--ink); color: var(--paper); display: grid; place-items: center; }
    .brand-mark svg { width: 16px; height: 16px; }
    nav.main { display: flex; gap: 32px; }
    nav.main a { text-decoration: none; font-size: 15px; font-weight: 500; color: var(--muted); transition: color .2s; }
    nav.main a:hover { color: var(--ink); }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 12px 22px; border-radius: 999px; border: 1.5px solid var(--ink);
      background: var(--ink); color: var(--paper);
      font: inherit; font-size: 15px; font-weight: 600; text-decoration: none; cursor: pointer;
      transition: transform .15s, background .2s, color .2s, border-color .2s;
    }
    .btn:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn:active { transform: scale(.98); }
    .btn:disabled { opacity: .6; cursor: wait; }
    .btn.sm { padding: 9px 18px; font-size: 14px; }
    .btn.light { background: var(--paper); color: var(--ink); border-color: var(--paper); }
    .btn.light:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn.outline-light { background: transparent; color: var(--paper); border-color: rgba(243,239,230,.4); }
    .btn.outline-light:hover { background: var(--paper); color: var(--ink); border-color: var(--paper); }

    /* Hero */
    .hero { padding: 72px 0 88px; }
    .hero-grid { display: grid; grid-template-columns: 1.15fr .85fr; gap: 56px; align-items: center; }
    .tag {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 7px 14px; border: 1px solid var(--line); border-radius: 999px;
      background: var(--white); color: var(--muted);
    }
    .tag i { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); display: block; }
    h1 {
      margin: 24px 0 0;
      font-size: clamp(46px, 7.2vw, 96px);
      line-height: .98; letter-spacing: -.045em; font-weight: 800;
    }
    h1 .serif { color: var(--accent); letter-spacing: -.02em; }
    .lead { margin: 28px 0 0; max-width: 540px; font-size: 19px; color: var(--muted); }

    .signup { margin-top: 36px; max-width: 500px; }
    .signup-row {
      display: flex; gap: 6px; padding: 6px;
      background: var(--white); border: 1.5px solid var(--ink); border-radius: 999px;
    }
    .signup input {
      flex: 1; min-width: 0; border: 0; background: transparent; outline: none;
      padding: 0 18px; font: inherit; font-size: 16px; color: var(--ink);
    }
    .signup input::placeholder { color: #8d887a; }
    .signup-row:focus-within { box-shadow: 0 0 0 4px rgba(255, 74, 28, .2); border-color: var(--accent); }
    .signup .note { margin: 12px 4px 0; font-size: 13px; color: var(--muted); }
    #formMessage { margin: 12px 4px 0; font-size: 14px; font-weight: 600; min-height: 1.2em; }
    #formMessage.ok { color: #1c7a3f; }
    #formMessage.err { color: #b3261e; }

    /* Demo card */
    .demo {
      background: var(--white); border: 1.5px solid var(--ink); border-radius: 20px;
      box-shadow: 8px 8px 0 var(--ink); overflow: hidden; transform: rotate(1.2deg);
    }
    .demo-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; border-bottom: 1.5px solid var(--ink); background: var(--paper-2); }
    .demo-body { padding: 20px 20px 22px; }
    .bubble { background: var(--paper); border: 1px solid var(--line); border-radius: 14px 14px 14px 4px; padding: 14px 16px; font-size: 15px; }
    .demo h4 { margin: 20px 0 8px; color: var(--accent); font-weight: 500; }
    .demo ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }
    .demo li { display: grid; grid-template-columns: 24px 1fr; gap: 8px; font-size: 15px; }
    .demo li b { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--accent); padding-top: 3px; }
    .demo-foot { padding: 11px 18px; border-top: 1px dashed var(--line); color: var(--muted); }

    /* Strip */
    .strip { border-block: 1.5px solid var(--ink); background: var(--ink); color: var(--paper); }
    .strip .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px 32px; padding-top: 16px; padding-bottom: 16px; }
    .strip span::before { content: "●"; color: var(--accent); margin-right: 10px; font-size: 9px; vertical-align: 2px; }

    /* Sections */
    section { padding: 96px 0; }
    .eyebrow { color: var(--accent); }
    h2 {
      margin: 14px 0 0; max-width: 780px;
      font-size: clamp(32px, 4.6vw, 56px); line-height: 1.04; letter-spacing: -.035em; font-weight: 800;
    }
    h2 .serif { font-weight: 400; letter-spacing: -.01em; }

    /* Mission rows */
    .rows { margin-top: 56px; border-top: 1.5px solid var(--ink); }
    .row { display: grid; grid-template-columns: 90px 1fr 1.2fr; gap: 32px; padding: 32px 0; border-bottom: 1px solid var(--line); align-items: start; }
    .row .num { color: var(--accent); padding-top: 8px; }
    .row h3 { margin: 0; font-size: 28px; line-height: 1.1; letter-spacing: -.025em; font-weight: 700; }
    .row p { margin: 0; color: var(--muted); }

    /* Modules (dark) */
    .dark { background: var(--ink); color: var(--paper); }
    .dark h2 { color: var(--paper); }
    .modules { margin-top: 56px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .module {
      border: 1px solid rgba(243, 239, 230, .2); border-radius: 20px; padding: 30px 28px 32px;
      display: flex; flex-direction: column; gap: 14px; min-height: 320px;
      transition: border-color .2s, background .2s, transform .2s;
    }
    .module:hover { border-color: var(--accent); background: rgba(255, 74, 28, .06); transform: translateY(-4px); }
    .module .big { font-size: 64px; line-height: 1; font-weight: 800; color: rgba(255, 74, 28, .15); }
    .module h3 { margin: 0; font-size: 22px; letter-spacing: -.02em; }
    .module p { margin: 0; color: rgba(243, 239, 230, .7); font-size: 15px; line-height: 1.6; }
    .module .cta { margin-top: auto; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; color: var(--accent); text-decoration: none; }
    .module .cta::after { content: "→"; transition: transform .2s; }
    .module:hover .cta::after { transform: translateX(4px); }

    /* Roadmap table */
    .roadmap { margin-top: 48px; overflow-x: auto; }
    .roadmap table { width: 100%; border-collapse: collapse; font-size: 15px; }
    .roadmap th, .roadmap td { padding: 16px 20px; text-align: left; border-bottom: 1px solid var(--line); }
    .roadmap th { font-weight: 600; color: var(--muted); font-size: 13px; text-transform: uppercase; letter-spacing: .06em; }
    .roadmap tr:last-child td { border-bottom: 0; }
    .roadmap .q { font-family: 'JetBrains Mono', monospace; font-weight: 600; color: var(--accent); white-space: nowrap; }
    .roadmap .phase { font-weight: 600; }
    .roadmap .desc { color: var(--muted); max-width: 50ch; }
    .roadmap .status { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .roadmap .status.now { background: rgba(255, 74, 28, .15); color: var(--accent); border: 1px solid var(--accent); }
    .roadmap .status.next { background: var(--paper-2); color: var(--muted); border: 1px solid var(--line); }

    /* Contribute CTA */
    .cta-band {
      border-radius: 28px; background: var(--ink); color: var(--paper);
      padding: 64px 40px; text-align: center; position: relative; overflow: hidden;
    }
    .cta-band::before {
      content: ""; position: absolute; inset: 0;
      background: radial-gradient(ellipse 80% 50% at 50% 0%, rgba(255, 74, 28, .12), transparent);
      pointer-events: none;
    }
    .cta-band h2 { max-width: 720px; margin: 0 auto 16px; }
    .cta-band p { max-width: 560px; margin: 0 auto 32px; color: rgba(243, 239, 230, .7); }
    .cta-band .btn-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }

    /* Footer */
    footer.site { padding: 48px 0; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; }
    footer.site .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 24px; align-items: center; }
    footer.site a { color: var(--accent); text-decoration: none; border-bottom: 1px solid transparent; transition: border-color .2s; }
    footer.site a:hover { border-color: var(--accent); }
    .disclaimer { max-width: 560px; color: var(--muted); font-size: 13px; line-height: 1.6; }
    .disclaimer strong { color: var(--ink); }

    /* Responsive */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
    }
    @media (max-width: 900px) {
      .hero-grid { grid-template-columns: 1fr; gap: 40px; }
      .demo { transform: none; }
      .row { grid-template-columns: 60px 1fr; grid-template-rows: auto auto 1fr; gap: 8px 24px; }
      .row .num { grid-row: span 2; }
      .modules { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .roadmap th:nth-child(3), .roadmap td:nth-child(3) { display: none; }
    }
  </style>
</head>
<body>
  <header class="site">
    <div class="wrap">
      <a href="#" class="brand" aria-label="StandUp AI Home">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
        </span>
        StandUp <span class="serif" style="color:var(--accent)">AI</span>
      </a>
      <nav class="main" aria-label="Main navigation">
        <a href="#mission">Mission</a>
        <a href="#modules">Modules</a>
        <a href="#roadmap">Roadmap</a>
        <a href="#contribute">Join Us</a>
      </nav>
      <a href="#signup" class="btn sm">Join Waitlist</a>
    </div>
  </header>

  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div>
        <div class="tag" aria-label="Status"><i></i><span class="mono">100% Free · Youth-Led · Launching 2027</span></div>
        <h1 id="hero-title">Know your rights.<br><span class="serif">Own your voice.</span></h1>
        <p class="lead">StandUp AI is a non-profit, youth-built platform that translates complex laws, school policies, and digital rights into plain language—so teenagers can take informed civic action.</p>

        <form id="waitlistForm" class="signup" action="/api/waitlist" method="POST">
          <div class="signup-row">
            <input type="email" id="emailInput" name="email" required placeholder="Enter your email for early access…" autocomplete="email" aria-label="Email address">
            <button type="submit" class="btn light sm" id="submitBtn">Get Early Access</button>
          </div>
          <p class="note">No spam. Always 100% free for students &amp; youth worldwide.</p>
          <p id="formMessage" aria-live="polite"></p>
        </form>
      </div>

      <figure class="demo" aria-label="Rights Decoder example output">
        <div class="demo-bar">
          <div style="display:flex;gap:6px;">
            <span style="width:12px;height:12px;border-radius:50%;background:#FF5F57;"></span>
            <span style="width:12px;height:12px;border-radius:50%;background:#FEBC2E;"></span>
            <span style="width:12px;height:12px;border-radius:50%;background:#28C840;"></span>
          </div>
          <span class="mono" style="color:var(--muted);font-size:11px;">rights-decoder v0.1</span>
        </div>
        <div class="demo-body">
          <div class="bubble">"My school banned our LGBTQ+ club. Can they do that?"</div>
          <h4>Your Rights (Plain English)</h4>
          <ul>
            <li><b>1.</b> Public schools can't ban clubs based on viewpoint (Equal Access Act, 1984).</li>
            <li><b>2.</b> If they allow <em>any</em> non-curricular club, they must allow all.</li>
            <li><b>3.</b> First Amendment protects student speech unless it disrupts class.</li>
          </ul>
          <h4>Next Steps</h4>
          <ul>
            <li><b>✓</b> Request the school's official club policy in writing.</li>
            <li><b>✓</b> Find a faculty advisor — schools rarely deny clubs with one.</li>
            <li><b>✓</b> Contact <a href="https://www.aclu.org" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">ACLU</a> or <a href="https://www.glsen.org" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">GLSEN</a> for a template demand letter.</li>
          </ul>
          <div class="demo-foot">Demo output · Not legal advice · <a href="#" style="color:var(--accent);">View sources</a></div>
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
      <h2 id="mission-title">Laws affect teens every day — <span class="serif">nobody teaches us how to read them.</span></h2>

      <div class="rows">
        <div class="row">
          <div class="num mono">01</div>
          <h3>No more legal jargon</h3>
          <p>School rulebooks, first job contracts, and platform terms are written to confuse. We translate them into clear, actionable facts you can actually use.</p>
        </div>
        <div class="row">
          <div class="num mono">02</div>
          <h3>Safe &amp; grounded AI</h3>
          <p>Strict safety guardrails and verified legal sources before launch — never guessing when your rights are on the line. Human review on every high-stakes answer.</p>
        </div>
        <div class="row">
          <div class="num mono">03</div>
          <h3>Real civic impact</h3>
          <p>Beyond knowing your rights, we help student councils and youth organizers draft petitions, proposals, and community campaigns that get results.</p>
        </div>
      </div>
    </div>
  </section>

  <section id="modules" class="dark" aria-labelledby="modules-title">
    <div class="wrap">
      <p class="eyebrow mono">What we're building</p>
      <h2 id="modules-title">Three tools <span class="serif">built for youth empowerment</span></h2>

      <div class="modules">
        <article class="module">
          <span class="big">01</span>
          <h3>Rights Decoder</h3>
          <p>Describe a situation at school, work, or online. Get a plain-language breakdown of key principles, what rules to check, and safe next steps — with citations.</p>
          <a href="#signup" class="cta">Try the demo above</a>
        </article>
        <article class="module">
          <span class="big">02</span>
          <h3>StandUp Simulator</h3>
          <p>Practice calm, respectful, fact-based communication in realistic roleplay scenarios — talking to a principal, a boss, or a platform moderator — before doing it for real.</p>
          <a href="#signup" class="cta">Join alpha testers</a>
        </article>
        <article class="module">
          <span class="big">03</span>
          <h3>Civic Action Kit</h3>
          <p>Turn an idea for a safer school or greener neighbourhood into a structured proposal, formal letter, petition template, or volunteer roadmap — ready to send.</p>
          <a href="#signup" class="cta">Get templates early</a>
        </article>
      </div>
    </div>
  </section>

  <section id="roadmap" aria-labelledby="roadmap-title">
    <div class="wrap">
      <p class="eyebrow mono">Execution plan</p>
      <h2 id="roadmap-title">2027 Roadmap</h2>
      <p style="margin-top:16px;max-width:600px;color:var(--muted);">We are in pre-launch — assembling our youth team, advisory mentors, and safety framework. Dates are targets, not promises.</p>

      <div class="roadmap">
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
      <div class="cta-band">
        <p class="eyebrow mono">Join the build</p>
        <h2 id="contribute-title">Are you a teenager who wants to build this?</h2>
        <p>We're looking for teen developers, UI/UX designers, researchers, and content creators to shape StandUp AI from day one. Mentors &amp; NGOs welcome too.</p>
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
      <p>© 2026–2027 StandUp AI. 100% Free &amp; Youth-Led.</p>
    </div>
  </footer>

  <script>
    (function () {
      const form = document.getElementById('waitlistForm');
      const input = document.getElementById('emailInput');
      const btn = document.getElementById('submitBtn');
      const msg = document.getElementById('formMessage');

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
            body: JSON.stringify({ email })
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.ok) {
            msg.textContent = "You're on the list (" + email + ")! We'll notify you before our Q2 2027 Alpha.";
            msg.className = 'ok';
            input.value = '';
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

/** @param {Request} request */
/** @param {Env} env */
async function handleWaitlist(request, env) {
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
  if (payload._hp) {
    return json({ ok: true }); // silent drop
  }

  // Write to KV if bound
  if (env.WAITLIST) {
    try {
      const key = `wl:${email}`;
      const existing = await env.WAITLIST.get(key);
      if (!existing) {
        await env.WAITLIST.put(key, new Date().toISOString());
      }
    } catch (e) {
      console.error('KV write failed:', e);
      // Не чупим UX-а — само логираме
    }
  }

  return json({ ok: true });
}

function json(data, status = 2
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
