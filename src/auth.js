const AUTH_ORIGIN = 'https://auth.vasko.blog';
const SITE_ORIGIN = 'https://standup.vasko.blog';
const PROJECT = 'standup';
const SESSION_COOKIE = 'standup_session';
const SESSION_SECONDS = 24 * 60 * 60;
const PROJECT_ROLES = new Set(['owner', 'manager']);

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

export async function verifyProjectToken(token) {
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
  if (user?.project !== PROJECT || !PROJECT_ROLES.has(user?.projectRole)) {
    return { status: 'forbidden' };
  }

  return { status: 'authorized', user };
}

export async function handleAuthCallback(request) {
  const token = new URL(request.url).searchParams.get('token');
  if (
    !token ||
    token.length > 8192 ||
    !/^[A-Za-z0-9+/_=-]+\.[A-Za-z0-9+/_=-]+$/.test(token)
  ) {
    return authResponse('The sign-in response was missing or invalid. Please try again.', 400);
  }

  const result = await verifyProjectToken(token);
  if (result.status === 'unavailable') {
    return authResponse('Sign-in is temporarily unavailable. Please try again shortly.', 503);
  }
  if (result.status === 'forbidden') {
    return authResponse('This account does not have access to the StandUp project.', 403);
  }
  if (result.status !== 'authorized') {
    return authResponse('Your sign-in session could not be verified. Please try again.', 401);
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: '/in',
      'Set-Cookie': `${SESSION_COOKIE}=${token}; Path=/in; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function authenticateRequest(request) {
  const token = getSessionToken(request.headers.get('Cookie'));
  if (!token) return { status: 'unauthenticated' };
  return verifyProjectToken(token);
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/in; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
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

function getSessionToken(cookieHeader) {
  const prefix = `${SESSION_COOKIE}=`;
  const value = (cookieHeader || '')
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(prefix))
    ?.slice(prefix.length);

  if (!value || value.length > 8192 || !/^[A-Za-z0-9+/_=-]+\.[A-Za-z0-9+/_=-]+$/.test(value)) {
    return null;
  }
  return value;
}
