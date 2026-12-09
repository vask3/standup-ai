const IMAP_HOST = 'imap.abv.bg';
const POP3_HOST = 'pop3.abv.bg';
const SMTP_HOST = 'smtp.abv.bg';
const MAX_MESSAGES = 12;
const MAX_MESSAGE_BYTES = 16_384;
const MAX_BODY_LENGTH = 20_000;

export async function handleMailApi(request, user, { openSocket: socketFactory = openSocket } = {}) {
  const path = new URL(request.url).pathname;
  const payload = await readPayload(request);
  if (payload instanceof Response) return payload;

  const email = normalizeEmail(payload.email);
  if (!email || email !== projectMailboxFor(user?.email)) {
    return json({ error: 'Use the ABV mailbox associated with your project account.' }, 403);
  }
  if (typeof payload.password !== 'string' || payload.password.length < 1 || payload.password.length > 512 || /[\r\n\0]/.test(payload.password)) {
    return json({ error: 'Enter a valid ABV mailbox password.' }, 400);
  }

  try {
    if (path === '/mail/api/inbox') {
      return json({ messages: await fetchInbox(email, payload.password, socketFactory) });
    }
    if (path === '/mail/api/message') {
      return json(await fetchMessage(email, payload.password, payload.uid, socketFactory));
    }
    if (path === '/mail/api/send') {
      await sendMail(email, payload.password, payload, socketFactory);
      return json({ sent: true });
    }
    return json({ error: 'Not found' }, 404);
  } catch (error) {
    if (error instanceof MailError) return json({ error: error.message }, error.status);
    console.error('ABV mail request failed:', error?.name || 'Unknown error');
    return json({ error: 'Could not connect to ABV mail. Check IMAP, POP3, and SMTP access and try again.' }, 502);
  }
}

export function renderMailPage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>Staff email — StandUp AI</title>
  <style>
    :root{color-scheme:dark;--bg:#0B0F19;--panel:#131A2A;--ink:#F8FAFC;--muted:#94A3B8;--line:#263248;--accent:#A3E635;--blue:#3B82F6}
    *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
    main{max-width:980px;margin:32px auto;padding:0 20px}h1,h2,p{margin-top:0}h1{font-size:30px}
    .panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;margin:18px 0}
    .muted,.note{color:var(--muted);font-size:14px}.row{display:flex;gap:12px;align-items:end;flex-wrap:wrap}
    label{display:block;font-size:14px;margin:0 0 6px}.field{flex:1;min-width:220px}
    input,textarea{width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:8px;background:#0F1625;color:var(--ink);font:inherit}
    textarea{min-height:140px;resize:vertical}.btn{display:inline-flex;align-items:center;justify-content:center;padding:11px 16px;border:1px solid var(--accent);border-radius:8px;background:var(--accent);color:#0B0F19;font:inherit;font-weight:700;cursor:pointer}
    .btn:disabled{opacity:.55;cursor:wait}.outline{background:transparent;color:var(--ink);border-color:var(--line)}
    .toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px}.status{min-height:1.4em;color:var(--muted);font-size:14px}
    .status.error{color:#FDA4AF}.message{border-top:1px solid var(--line);padding:14px 0}.message:first-child{border-top:0}
    .message button{padding:7px 10px;border:1px solid var(--line);border-radius:7px;background:transparent;color:var(--ink);font:inherit;cursor:pointer}
    .message-head{display:flex;justify-content:space-between;gap:12px}.message-subject{font-weight:700;overflow-wrap:anywhere}.message-meta{color:var(--muted);font-size:13px;overflow-wrap:anywhere}
    .preview{margin:8px 0;color:#CBD5E1;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}
    .detail-body{white-space:pre-wrap;overflow-wrap:anywhere;max-height:60vh;overflow:auto;background:#0F1625;border:1px solid var(--line);border-radius:8px;padding:14px}
    .hidden{display:none!important}.back{color:var(--accent);text-decoration:none}.top{display:flex;justify-content:space-between;align-items:center;gap:16px}
    @media(max-width:600px){main{margin:20px auto;padding:0 12px}.panel{padding:15px}.field{min-width:100%}.row>.btn{width:100%}.top{align-items:flex-start}}
  </style>
</head>
<body>
<main>
  <div class="top"><div><a class="back" href="/in">← Workspace</a><h1>Staff email</h1></div><a class="back" href="https://mail.abv.bg/" target="_blank" rel="noopener noreferrer">Open ABV webmail</a></div>
  <section class="panel" id="connectPanel">
    <h2>Connect your mailbox</h2>
    <p class="note">Each employee connects only their own ABV mailbox. The password stays in this browser session and is not saved by StandUp AI. The inbox refreshes while this page is open.</p>
    <form id="connectForm">
      <div class="row"><div class="field"><label for="email">Mailbox</label><input id="email" type="email" autocomplete="off" placeholder="name@standup.vasko.blog" required></div>
      <div class="field"><label for="password">ABV password</label><input id="password" type="password" autocomplete="current-password" required maxlength="512"></div>
      <button class="btn" id="connectButton">Connect</button></div>
    </form><p id="connectStatus" class="status" role="status"></p>
  </section>
  <section class="panel hidden" id="mailPanel">
    <div class="toolbar"><div><h2 id="connectedAs"></h2><p class="note">Inbox updates every minute while this page remains open.</p></div><button class="btn outline" id="disconnectButton" type="button">Disconnect</button></div>
    <p id="inboxStatus" class="status" role="status"></p><div id="messages"></div>
    <article id="messageDetail" class="hidden"><div class="toolbar"><h3 id="detailSubject"></h3><button class="btn outline" id="closeMessage" type="button">Close</button></div><p id="detailMeta" class="message-meta"></p><pre id="detailBody" class="detail-body"></pre></article>
  </section>
  <section class="panel hidden" id="composePanel">
    <h2>Send email</h2>
    <form id="sendForm"><div class="field"><label for="to">To</label><input id="to" type="email" maxlength="254" required></div>
    <div class="field" style="margin-top:12px"><label for="subject">Subject</label><input id="subject" maxlength="180" required></div>
    <div class="field" style="margin-top:12px"><label for="body">Message</label><textarea id="body" maxlength="${MAX_BODY_LENGTH}" required></textarea></div>
    <button class="btn" id="sendButton" style="margin-top:12px">Send</button></form><p id="sendStatus" class="status" role="status"></p>
  </section>
</main>
<script>
(() => {
  const $ = id => document.getElementById(id);
  let mailboxPassword = '';
  let refreshTimer;
  let busy = false;
  let email = '';
  const setStatus = (id, text, error = false) => { $(id).textContent = text; $(id).classList.toggle('error', error); };
  async function api(path, body) {
    const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Mail request failed.');
    return result;
  }
  function showConnected() {
    $('connectPanel').classList.add('hidden');
    $('mailPanel').classList.remove('hidden');
    $('composePanel').classList.remove('hidden');
    $('connectedAs').textContent = email;
  }
  function renderMessages(messages) {
    const list = $('messages');
    list.replaceChildren();
    if (!messages.length) { list.textContent = 'No messages in the inbox.'; return; }
    for (const message of messages) {
      const item = document.createElement('article');
      item.className = 'message';
      const head = document.createElement('div');
      head.className = 'message-head';
      const subject = document.createElement('span');
      subject.className = 'message-subject';
      subject.textContent = message.subject || '(no subject)';
      const date = document.createElement('span');
      date.className = 'message-meta';
      date.textContent = message.date || '';
      const sender = document.createElement('div');
      sender.className = 'message-meta';
      sender.textContent = 'From: ' + (message.from || 'Unknown sender');
      const preview = document.createElement('p');
      preview.className = 'preview';
      preview.textContent = message.preview || '';
      const open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Open message';
      open.addEventListener('click', () => openMessage(message.uid));
      head.append(subject, date);
      item.append(head, sender, preview, open);
      list.append(item);
    }
  }
  async function openMessage(uid) {
    setStatus('inboxStatus', 'Loading message…');
    try {
      const message = await api('/mail/api/message', { email, password: mailboxPassword, uid });
      $('detailSubject').textContent = message.subject || '(no subject)';
      $('detailMeta').textContent = 'From: ' + (message.from || 'Unknown sender') + (message.date ? ' · ' + message.date : '');
      $('detailBody').textContent = message.body || '(This message has no displayable text.)';
      $('messageDetail').classList.remove('hidden');
      setStatus('inboxStatus', '');
    } catch (error) { setStatus('inboxStatus', error.message, true); }
  }
  async function refreshInbox() {
    if (busy || !mailboxPassword) return;
    busy = true;
    try {
      const result = await api('/mail/api/inbox', { email, password: mailboxPassword });
      renderMessages(result.messages);
      setStatus('inboxStatus', 'Updated ' + new Date().toLocaleTimeString());
    } catch (error) {
      setStatus('inboxStatus', error.message, true);
      if (error.message.includes('password') || error.message.includes('credentials') || error.message.includes('authenticate')) disconnect();
    } finally { busy = false; }
  }
  function disconnect() {
    mailboxPassword = '';
    clearInterval(refreshTimer);
    $('mailPanel').classList.add('hidden');
    $('composePanel').classList.add('hidden');
    $('connectPanel').classList.remove('hidden');
    $('messages').replaceChildren();
    $('messageDetail').classList.add('hidden');
    $('connectForm').reset();
    email = '';
    setStatus('connectStatus', 'Disconnected.');
  }
  $('connectForm').addEventListener('submit', async event => {
    event.preventDefault();
    email = $('email').value.trim();
    const passwordInput = $('password');
    const password = passwordInput.value;
    passwordInput.value = '';
    $('connectButton').disabled = true;
    setStatus('connectStatus', 'Connecting to ABV…');
    try {
      const initial = await api('/mail/api/inbox', { email, password });
      mailboxPassword = password;
      showConnected();
      renderMessages(initial.messages);
      setStatus('inboxStatus', 'Updated ' + new Date().toLocaleTimeString());
      refreshTimer = setInterval(refreshInbox, 60_000);
    } catch (error) {
      setStatus('connectStatus', error.message, true);
    } finally { $('connectButton').disabled = false; }
  });
  $('disconnectButton').addEventListener('click', disconnect);
  $('closeMessage').addEventListener('click', () => $('messageDetail').classList.add('hidden'));
  $('sendForm').addEventListener('submit', async event => {
    event.preventDefault();
    $('sendButton').disabled = true;
    setStatus('sendStatus', 'Sending…');
    try {
      await api('/mail/api/send', {
        email, password: mailboxPassword, to: $('to').value,
        subject: $('subject').value, body: $('body').value,
      });
      $('sendForm').reset();
      setStatus('sendStatus', 'Email sent.');
      await refreshInbox();
    } catch (error) { setStatus('sendStatus', error.message, true); }
    finally { $('sendButton').disabled = false; }
  });
  window.addEventListener('pagehide', () => { mailboxPassword = ''; clearInterval(refreshTimer); });
})();
</script>
</body></html>`;
}

async function fetchInbox(email, password, socketFactory) {
  try {
    return await fetchImapInbox(email, password, socketFactory);
  } catch (imapError) {
    if (imapError instanceof MailError && imapError.status === 401) throw imapError;
    try {
      return await fetchPop3Inbox(email, password, socketFactory);
    } catch (pop3Error) {
      if (pop3Error instanceof MailError && [401, 413].includes(pop3Error.status)) throw pop3Error;
      const reason = pop3Error instanceof MailError ? pop3Error.message : 'check the Worker network connection';
      throw new MailError(`Could not connect to ABV inbox over IMAP or POP3. ${reason}`, 502);
    }
  }
}

async function fetchImapInbox(email, password, socketFactory) {
  const client = await ImapClient.connect(socketFactory);
  try {
    await client.login(email, password);
    await client.command('SELECT INBOX');
    const search = await client.command('UID SEARCH ALL');
    const uids = (search.match(/^\* SEARCH(?: ([\d ]+))?/m)?.[1] || '')
      .trim().split(/\s+/).filter(Boolean).slice(-MAX_MESSAGES).reverse();
    const messages = [];
    for (const uid of uids) {
      const response = await client.command(`UID FETCH ${uid} (BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE CONTENT-TYPE CONTENT-TRANSFER-ENCODING)] BODY.PEEK[TEXT]<0.4096>)`, MAX_MESSAGE_BYTES);
      const literals = extractImapLiterals(response);
      if (!literals.length) continue;
      const headers = parseHeaders(literals[0]);
      messages.push({
        uid: `imap:${uid}`,
        from: decodeMimeWords(headers.from || ''),
        subject: decodeMimeWords(headers.subject || ''),
        date: headers.date || '',
        preview: makePreview(literals[1] || new Uint8Array(), headers),
      });
    }
    return messages;
  } finally {
    await client.close();
  }
}

async function fetchPop3Inbox(email, password, socketFactory) {
  const client = await Pop3Client.connect(socketFactory);
  try {
    await client.login(email, password);
    const listing = await client.list();
    const uidls = await client.uidl();
    const uidByNumber = parsePop3Pairs(uidls);
    const recent = parsePop3Pairs(listing)
      .sort((left, right) => right.number - left.number)
      .slice(0, MAX_MESSAGES);
    const messages = [];
    for (const item of recent) {
      const uidl = uidByNumber.find(entry => entry.number === item.number)?.value;
      if (!uidl) continue;
      const raw = await client.top(item.number, 12);
      const { headers, body } = parsePop3Message(raw);
      messages.push({
        uid: `pop3:${encodeMessageId(uidl)}`,
        from: decodeMimeWords(headers.from || ''),
        subject: decodeMimeWords(headers.subject || ''),
        date: headers.date || '',
        preview: makePreview(new TextEncoder().encode(body), headers),
      });
    }
    return messages;
  } finally {
    await client.close();
  }
}

async function fetchMessage(email, password, uid, socketFactory) {
  const messageId = String(uid || '');
  const pop3Uid = /^pop3:([A-Za-z0-9_-]{1,128})$/.exec(messageId)?.[1];
  if (pop3Uid) return fetchPop3Message(email, password, pop3Uid, socketFactory);
  const imapUid = /^imap:(\d{1,20})$/.exec(messageId)?.[1];
  if (!imapUid) throw new MailError('Invalid message selection.', 400);
  const client = await ImapClient.connect(socketFactory);
  try {
    await client.login(email, password);
    await client.command('SELECT INBOX');
    const response = await client.command(`UID FETCH ${imapUid} (BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE CONTENT-TYPE CONTENT-TRANSFER-ENCODING)] BODY.PEEK[TEXT]<0.65536>)`, 100_000);
    const literals = extractImapLiterals(response);
    if (!literals.length) throw new MailError('The selected message is no longer available.', 404);
    const headers = parseHeaders(literals[0]);
    return {
      from: decodeMimeWords(headers.from || ''),
      subject: decodeMimeWords(headers.subject || ''),
      date: headers.date || '',
      body: makeReadableBody(literals[1] || new Uint8Array(), headers),
    };
  } finally {
    await client.close();
  }
}

async function fetchPop3Message(email, password, encodedUidl, socketFactory) {
  const uidl = decodeMessageId(encodedUidl);
  if (!uidl || /[\s\r\n\0]/.test(uidl)) throw new MailError('Invalid message selection.', 400);
  const client = await Pop3Client.connect(socketFactory);
  try {
    await client.login(email, password);
    const uidls = parsePop3Pairs(await client.uidl());
    const item = uidls.find(entry => entry.value === uidl);
    if (!item) throw new MailError('The selected message is no longer available.', 404);
    const raw = await client.top(item.number, 200, 100_000);
    const { headers, body } = parsePop3Message(raw);
    return {
      from: decodeMimeWords(headers.from || ''),
      subject: decodeMimeWords(headers.subject || ''),
      date: headers.date || '',
      body: makeReadableBody(new TextEncoder().encode(body), headers),
    };
  } finally {
    await client.close();
  }
}

function parsePop3Pairs(response) {
  return response.split(/\r?\n/).map(line => {
    const match = /^(\d+)\s+(\S+)$/.exec(line);
    return match ? { number: Number(match[1]), value: match[2] } : null;
  }).filter(Boolean);
}

function parsePop3Message(raw) {
  const separator = raw.search(/\r?\n\r?\n/);
  const headerText = separator < 0 ? raw : raw.slice(0, separator);
  const body = separator < 0 ? '' : raw.slice(separator).replace(/^\r?\n/, '');
  return { headers: parseHeaders(new TextEncoder().encode(headerText)), body };
}

async function sendMail(email, password, payload, socketFactory) {
  const to = normalizeEmail(payload.to);
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const body = typeof payload.body === 'string' ? payload.body : '';
  if (!to || subject.length < 1 || subject.length > 180 || /[\r\n]/.test(subject) ||
      body.trim().length < 1 || body.length > MAX_BODY_LENGTH) {
    throw new MailError('Enter a valid recipient, subject, and message.', 400);
  }
  const client = await SmtpClient.connect(socketFactory);
  try {
    await client.send(email, password, to, subject, body);
  } finally {
    await client.close();
  }
}

async function readPayload(request) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return json({ error: 'Expected a JSON request.' }, 415);
  }
  const text = await request.text();
  if (text.length > MAX_BODY_LENGTH + 4096) return json({ error: 'Mail request is too large.' }, 413);
  try {
    const payload = JSON.parse(text);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('invalid');
    return payload;
  } catch {
    return json({ error: 'Invalid mail request.' }, 400);
  }
}

class ImapClient {
  constructor(socket) {
    this.socket = socket;
    this.reader = new WireReader(socket.readable.getReader());
    this.writer = socket.writable.getWriter();
    this.sequence = 0;
  }

  static async connect(socketFactory = openSocket) {
    const socket = await socketFactory(IMAP_HOST, 993);
    const client = new ImapClient(socket);
    try {
      const greeting = await client.reader.readLine();
      if (!/^\* (OK|PREAUTH)\b/i.test(greeting)) {
        throw new MailError('ABV did not accept the IMAP connection.', 502);
      }
    } catch (error) {
      await client.close();
      throw error;
    }
    return client;
  }

  async login(email, password) {
    await this.command(`LOGIN "${quoteImap(email)}" "${quoteImap(password)}"`);
  }

  async command(command, maxBytes = 2_000_000) {
    const tag = `A${String(++this.sequence).padStart(4, '0')}`;
    await this.writer.write(new TextEncoder().encode(`${tag} ${command}\r\n`));
    const response = await this.reader.readImapResponse(tag, maxBytes);
    const finalLine = decodeText(response).trim().split('\r\n').at(-1) || '';
    if (!finalLine.startsWith(`${tag} `)) throw new MailError('Unexpected response from ABV IMAP.', 502);
    if (!new RegExp(`^${tag} OK\\b`, 'i').test(finalLine)) {
      if (/\bNO\b/i.test(finalLine) && /AUTH|LOGIN/i.test(command)) {
        throw new MailError('ABV rejected the mailbox credentials. Check the password and enable IMAP access.', 401);
      }
      throw new MailError('ABV could not complete the IMAP request.', 502);
    }
    return response;
  }

  async close() {
    try { await this.writer?.close(); } catch {}
    try { await this.socket?.close(); } catch {}
  }
}

class Pop3Client {
  constructor(socket) {
    this.socket = socket;
    this.reader = new WireReader(socket.readable.getReader());
    this.writer = socket.writable.getWriter();
    this.authenticated = false;
  }

  static async connect(socketFactory = openSocket) {
    const socket = await socketFactory(POP3_HOST, 995);
    const client = new Pop3Client(socket);
    try {
      const greeting = await client.reader.readLine();
      if (!/^\+OK\b/i.test(greeting)) throw new MailError('ABV did not accept the POP3 connection.', 502);
    } catch (error) {
      await client.close();
      throw error;
    }
    return client;
  }

  async login(email, password) {
    await this.command(`USER ${email}`, true);
    await this.command(`PASS ${password}`, true);
    this.authenticated = true;
  }

  async list() {
    await this.command('LIST');
    return this.reader.readPop3Multiline(1_000_000);
  }

  async uidl() {
    await this.command('UIDL');
    return this.reader.readPop3Multiline(1_000_000);
  }

  async top(number, lines, maxBytes = MAX_MESSAGE_BYTES) {
    await this.command(`TOP ${number} ${lines}`);
    return this.reader.readPop3Multiline(maxBytes);
  }

  async command(command, credentials = false) {
    await this.writer.write(new TextEncoder().encode(`${command}\r\n`));
    const response = await this.reader.readLine();
    if (!/^\+OK\b/i.test(response)) {
      if (credentials) throw new MailError('ABV rejected the mailbox credentials. Check the password and enable POP3 access.', 401);
      throw new MailError('ABV could not complete the POP3 request.', 502);
    }
  }

  async close() {
    if (this.authenticated) {
      try { await this.command('QUIT'); } catch {}
    }
    try { await this.writer?.close(); } catch {}
    try { await this.socket?.close(); } catch {}
  }
}

class SmtpClient {
  constructor(socket) {
    this.socket = socket;
    this.reader = new WireReader(socket.readable.getReader());
    this.writer = socket.writable.getWriter();
  }

  static async connect(socketFactory = openSocket) {
    const socket = await socketFactory(SMTP_HOST, 465);
    const client = new SmtpClient(socket);
    try {
      const greeting = await client.reader.readSmtpResponse();
      if (greeting.code !== 220) throw new MailError('ABV did not accept the SMTP connection.', 502);
    } catch (error) {
      await client.close();
      throw error;
    }
    return client;
  }

  async send(email, password, to, subject, body) {
    const hostname = new URL('https://standup.vasko.blog').hostname;
    await this.command(`EHLO ${hostname}`, 250);
    await this.command('AUTH LOGIN', 334);
    await this.command(encodeBase64(email), 334);
    await this.command(encodeBase64(password), 235);
    await this.command(`MAIL FROM:<${email}>`, 250);
    await this.command(`RCPT TO:<${to}>`, [250, 251]);
    await this.command('DATA', 354);
    const encodedSubject = `=?UTF-8?B?${encodeBase64(subject)}?=`;
    const encodedBody = encodeBase64(body.replace(/\r?\n/g, '\r\n')).match(/.{1,76}/g)?.join('\r\n') || '';
    const message = [
      `From: <${email}>`,
      `To: <${to}>`,
      `Subject: ${encodedSubject}`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      encodedBody,
      '.',
      '',
    ].join('\r\n');
    await this.writer.write(new TextEncoder().encode(message));
    const response = await this.reader.readSmtpResponse();
    if (response.code !== 250) throw new MailError('ABV did not accept the email for delivery.', 502);
    await this.command('QUIT', 221);
  }

  async command(command, expected) {
    await this.writer.write(new TextEncoder().encode(`${command}\r\n`));
    const response = await this.reader.readSmtpResponse();
    const accepted = Array.isArray(expected) ? expected.includes(response.code) : response.code === expected;
    if (!accepted) {
      if (response.code === 535 || response.code === 534) {
        throw new MailError('ABV rejected the mailbox credentials. Check the password and enable SMTP access.', 401);
      }
      throw new MailError('ABV could not complete the SMTP request.', 502);
    }
    return response;
  }

  async close() {
    try { await this.writer?.close(); } catch {}
    try { await this.socket?.close(); } catch {}
  }
}

async function openSocket(hostname, port) {
  let openMailSocket;
  try {
    ({ openMailSocket } = await import('./mail-sockets.js'));
  } catch (error) {
    console.error('ABV mail socket module failed to load:', error?.name || 'Unknown error');
    throw new MailError('Cloudflare TCP socket support is unavailable for mail connections.', 502);
  }
  try {
    return await openMailSocket(hostname, port);
  } catch (error) {
    const reason = classifySocketError(error);
    console.error('ABV mail socket connection failed:', JSON.stringify({
      hostname,
      port,
      errorName: error?.name || 'Unknown error',
      detail: String(error?.message || '').slice(0, 200),
      reason,
    }));
    throw new MailError(`Could not connect to ${hostname}:${port} over TLS (${reason}).`, 502);
  }
}

function classifySocketError(error) {
  const message = String(error?.message || '').toLowerCase();
  if (/dns|resolve|hostname|name lookup/.test(message)) return 'hostname lookup failed';
  if (/refused|econnrefused/.test(message)) return 'connection refused';
  if (/timeout|timed out|etimedout/.test(message)) return 'connection timed out';
  if (/tls|ssl|certificate|handshake/.test(message)) return 'TLS handshake failed';
  if (/blocked|disallowed|not allowed/.test(message)) return 'destination is blocked by the Worker network';
  return 'connection failed';
}

class WireReader {
  constructor(reader) {
    this.reader = reader;
    this.buffer = new Uint8Array();
  }

  async readLine() {
    return this.readLineWithLimit(1_000_000);
  }

  async readLineWithLimit(maxBytes) {
    while (true) {
      const end = findCrlf(this.buffer, 0);
      if (end >= 0) {
        const line = this.buffer.slice(0, end);
        this.buffer = this.buffer.slice(end + 2);
        return decodeText(line);
      }
      if (this.buffer.length > maxBytes) throw new MailError('ABV returned an oversized mail protocol line.', 413);
      await this.fill();
    }
  }

  async readPop3Multiline(maxBytes) {
    const lines = [];
    let totalBytes = 0;
    while (true) {
      const line = await this.readLineWithLimit(maxBytes);
      if (line === '.') return lines.join('\r\n');
      const content = line.startsWith('..') ? line.slice(1) : line;
      totalBytes += content.length + 2;
      if (totalBytes > maxBytes) {
        throw new MailError('ABV returned a POP3 response that is too large.', 413);
      }
      lines.push(content);
    }
  }

  async readImapResponse(tag, maxBytes) {
    while (true) {
      const end = findImapResponseEnd(this.buffer, tag);
      if (end >= 0) {
        const response = this.buffer.slice(0, end);
        this.buffer = this.buffer.slice(end);
        return response;
      }
      if (this.buffer.length > maxBytes) throw new MailError('ABV returned an email that is too large to display.', 413);
      await this.fill();
    }
  }

  async readSmtpResponse() {
    const lines = [];
    let code;
    while (true) {
      const line = await this.readLine();
      const match = /^(\d{3})([ -])/.exec(line);
      if (!match) throw new MailError('Unexpected response from ABV SMTP.', 502);
      code = Number(match[1]);
      lines.push(line);
      if (match[2] === ' ') return { code, lines };
    }
  }

  async fill() {
    const result = await this.reader.read();
    if (result.done) throw new MailError('ABV closed the mail connection unexpectedly.', 502);
    this.buffer = concatBytes(this.buffer, result.value);
  }
}

function findImapResponseEnd(bytes, tag) {
  let cursor = 0;
  while (cursor < bytes.length) {
    const lineEnd = findCrlf(bytes, cursor);
    if (lineEnd < 0) return -1;
    const line = decodeText(bytes.subarray(cursor, lineEnd));
    if (line.startsWith(`${tag} `)) return lineEnd + 2;
    const literal = /\{(\d+)\+?\}$/.exec(line);
    cursor = lineEnd + 2;
    if (literal) {
      const length = Number(literal[1]);
      if (cursor + length > bytes.length) return -1;
      cursor += length;
    }
  }
  return -1;
}

function extractImapLiterals(bytes) {
  const literals = [];
  let cursor = 0;
  while (cursor < bytes.length) {
    const lineEnd = findCrlf(bytes, cursor);
    if (lineEnd < 0) break;
    const line = decodeText(bytes.subarray(cursor, lineEnd));
    const literal = /\{(\d+)\+?\}$/.exec(line);
    cursor = lineEnd + 2;
    if (literal) {
      const length = Number(literal[1]);
      if (cursor + length > bytes.length) break;
      literals.push(bytes.slice(cursor, cursor + length));
      cursor += length;
    }
  }
  return literals;
}

function parseHeaders(bytes) {
  const headers = Object.create(null);
  let current;
  for (const line of decodeText(bytes).split(/\r?\n/)) {
    if (/^[ \t]/.test(line) && current) {
      headers[current] += ` ${line.trim()}`;
      continue;
    }
    const separator = line.indexOf(':');
    if (separator <= 0) continue;
    current = line.slice(0, separator).trim().toLowerCase();
    headers[current] = line.slice(separator + 1).trim();
  }
  return headers;
}

function makePreview(bytes, headers) {
  return makeReadableBody(bytes, headers).slice(0, 800);
}

function makeReadableBody(bytes, headers) {
  let text = decodeText(bytes);
  if (/boundary=/i.test(headers['content-type'] || '')) {
    const parts = text.split(/--[^\r\n]+(?:--)?\r?\n/).filter(part => part.trim());
    const plain = parts.find(part => /content-type:\s*text\/plain/i.test(part));
    text = plain || parts.find(part => /content-type:\s*text\/html/i.test(part)) || text;
    const separator = text.search(/\r?\n\r?\n/);
    if (separator >= 0) {
      const partHeaders = parseHeaders(new TextEncoder().encode(text.slice(0, separator)));
      text = text.slice(separator).replace(/^\r?\n/, '');
      return makeReadableBody(new TextEncoder().encode(text), partHeaders);
    }
  }
  const encoding = (headers['content-transfer-encoding'] || '').toLowerCase();
  if (encoding === 'base64') {
    try { text = decodeText(decodeBase64(text.replace(/\s/g, ''))); } catch { text = ''; }
  } else if (encoding === 'quoted-printable') {
    text = decodeQuotedPrintable(text);
  }
  if (/text\/html/i.test(headers['content-type'] || '')) {
    text = text.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
      .replace(/<br\s*\/?>|<\/p\s*>|<\/div\s*>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<').replace(/&gt;/gi, ' ')
      .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
  }
  return text.replace(/\0/g, '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim().slice(0, 65_536);
}

function decodeMimeWords(value) {
  return value.replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_all, charset, encoding, content) => {
    try {
      const bytes = encoding.toLowerCase() === 'b'
        ? decodeBase64(content)
        : new TextEncoder().encode(content.replace(/_/g, ' ').replace(/=([0-9a-f]{2})/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16))));
      return new TextDecoder(charset, { fatal: false }).decode(bytes);
    } catch {
      return content;
    }
  });
}

function decodeQuotedPrintable(value) {
  const bytes = [];
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '=' && value[i + 1] === '\r' && value[i + 2] === '\n') { i += 2; continue; }
    if (value[i] === '=' && /^[0-9a-f]{2}$/i.test(value.slice(i + 1, i + 3))) {
      bytes.push(parseInt(value.slice(i + 1, i + 3), 16)); i += 2;
    } else {
      bytes.push(value.charCodeAt(i) & 255);
    }
  }
  return decodeText(new Uint8Array(bytes));
}

function quoteImap(value) {
  if (/[\r\n\0]/.test(value)) throw new MailError('Invalid mailbox credentials.', 400);
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}

function projectMailboxFor(accountEmail) {
  const email = normalizeEmail(accountEmail);
  if (!email) return '';
  return `${email.slice(0, email.lastIndexOf('@'))}@standup.vasko.blog`;
}

function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function encodeMessageId(value) {
  return encodeBase64(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeMessageId(value) {
  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    return decodeText(decodeBase64(base64 + '='.repeat((4 - base64.length % 4) % 4)));
  } catch {
    return '';
  }
}

function decodeBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function decodeText(bytes) {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function findCrlf(bytes, start) {
  for (let index = start; index < bytes.length - 1; index++) {
    if (bytes[index] === 13 && bytes[index + 1] === 10) return index;
  }
  return -1;
}

function concatBytes(left, right) {
  const result = new Uint8Array(left.length + right.length);
  result.set(left);
  result.set(right, left.length);
  return result;
}

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

class MailError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
