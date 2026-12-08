const AUTH_ORIGIN = 'https://auth.vasko.blog';
const SITE_ORIGIN = 'https://standup.vasko.blog';
const PROJECT = 'standup';
const SESSION_COOKIE = 'standup_session';
const MAIL_SESSION_COOKIE = 'standup_mail_session';
const MAIL_LOGIN_COOKIE = 'standup_mail_login';
const SESSION_SECONDS = 24 * 60 * 60;
const PROJECT_ROLES = new Set(['owner', 'manager']);
const MAIL_PROJECT_ROLES = new Set([...PROJECT_ROLES, 'member']);

export function loginRedirect(clearCookie = false) {
  const loginUrl = new URL('/login', AUTH_ORIGIN);
  loginUrl.searchParams.set('project', PROJECT);
  loginUrl.searchParams.set('redirect', `${SITE_ORIGIN}/auth/callback`);
  const headers = new Headers({
    Location: loginUrl.toString(),
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  });
  if (clearCookie) headers.set('Set-Cookie', clearSessionCookie());
  return new Response(null, {
    status: 302,
    headers,
  });
}

export function mailLoginRedirect() {
  const response = loginRedirect();
  response.headers.set(
    'Set-Cookie',
    `${MAIL_LOGIN_COOKIE}=1; Path=/auth/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  );
  return response;
}

export async function verifyProjectToken(token, allowedRoles = PROJECT_ROLES) {
  let response;
  try {
    const url = new URL('/api/verify', AUTH_ORIGIN);
    url.searchParams.set('project', PROJECT);
    response = await fetch(url, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    console.error('Auth verification request failed:', error);
    return { status: 'unavailable' };
  }

  if (response.status === 401) return { status: 'unauthenticated' };
  if (response.status === 403) return { status: 'forbidden' };
  if (!response.ok) {
    console.error('Auth verification returned an unexpected status:', response.status);
    return { status: 'unavailable' };
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    console.error('Auth verification returned invalid JSON:', error);
    return { status: 'unavailable' };
  }

  const user = data?.user;
  if (data?.valid !== true) return { status: 'unauthenticated' };
  if (user?.project !== PROJECT || !allowedRoles.has(user?.projectRole)) {
    return { status: 'forbidden' };
  }

  return { status: 'authorized', user };
}

export async function handleAuthCallback(request) {
  const token = new URL(request.url).searchParams.get('token');
  const mailLogin = getCookieValue(request.headers.get('Cookie'), MAIL_LOGIN_COOKIE) === '1';
  if (
    !token ||
    token.length > 8192 ||
    !/^[A-Za-z0-9+/_=-]+\.[A-Za-z0-9+/_=-]+$/.test(token)
  ) {
    return callbackError('The sign-in response was missing or invalid. Please try again.', 400, mailLogin);
  }

  const result = await verifyProjectToken(token, mailLogin ? MAIL_PROJECT_ROLES : PROJECT_ROLES);
  if (result.status === 'unavailable') {
    return callbackError('Sign-in is temporarily unavailable. Please try again shortly.', 503, mailLogin);
  }
  if (result.status === 'forbidden') {
    return callbackError('This account does not have access to the StandUp project.', 403, mailLogin);
  }
  if (result.status !== 'authorized') {
    return callbackError('Your sign-in session could not be verified. Please try again.', 401, mailLogin);
  }

  const response = new Response(null, {
    status: 303,
    headers: {
      Location: mailLogin ? '/mail' : '/in',
      'Set-Cookie': mailLogin
        ? `${MAIL_SESSION_COOKIE}=${token}; Path=/mail; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`
        : `${SESSION_COOKIE}=${token}; Path=/in; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
  if (mailLogin) response.headers.append('Set-Cookie', clearMailLoginCookie());
  return response;
}

export async function authenticateRequest(request) {
  const token = getSessionToken(request.headers.get('Cookie'), SESSION_COOKIE);
  if (!token) return { status: 'unauthenticated' };
  return verifyProjectToken(token);
}

export async function authenticateMailRequest(request) {
  const token = getSessionToken(request.headers.get('Cookie'), MAIL_SESSION_COOKIE);
  if (!token) return { status: 'unauthenticated' };
  return verifyProjectToken(token, MAIL_PROJECT_ROLES);
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/in; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function clearMailLoginCookie() {
  return `${MAIL_LOGIN_COOKIE}=; Path=/auth/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function callbackError(message, status, mailLogin) {
  const response = authResponse(message, status);
  if (mailLogin) response.headers.append('Set-Cookie', clearMailLoginCookie());
  return response;
}

export function authLogoutRedirect() {
  const logoutUrl = new URL('/logout', AUTH_ORIGIN);
  logoutUrl.searchParams.set('redirect', SITE_ORIGIN);
  return logoutUrl.toString();
}

export function authResponse(message, status) {
  return new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>StandUp AI sign-in</title>
<body><main><h1>StandUp AI sign-in</h1><p>${message}</p><p><a href="/in/login">Try signing in again</a></p></main></body></html>`, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  });
}

function getSessionToken(cookieHeader, cookieName) {
  const value = getCookieValue(cookieHeader, cookieName);
  if (!value || value.length > 8192 || !/^[A-Za-z0-9+/_=-]+\.[A-Za-z0-9+/_=-]+$/.test(value)) {
    return null;
  }
  return value;
}

function getCookieValue(cookieHeader, cookieName) {
  const prefix = `${cookieName}=`;
  return (cookieHeader || '')
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(prefix))
    ?.slice(prefix.length);
}
