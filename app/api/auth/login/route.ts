import { NextResponse } from 'next/server';
import { accessConfigured, createSession, passwordMatches, requestBucket, requestFromSameOrigin, SESSION_COOKIE, SESSION_SECONDS } from '../../../../src/access.mjs';
import { getStore } from '../../../../lib/server/database';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!requestFromSameOrigin(request)) return NextResponse.json({ error: 'This request came from a different site.' }, { status: 403, headers });
  if (!accessConfigured(process.env)) return NextResponse.json({ error: 'Workspace access is not configured yet.' }, { status: 503, headers });
  try {
    const raw = await request.text();
    if (raw.length > 2048) return NextResponse.json({ error: 'The sign-in request is too large.' }, { status: 413, headers });
    let input: { password?: unknown };
    try { input = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Enter the workspace password.' }, { status: 400, headers }); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return NextResponse.json({ error: 'Enter the workspace password.' }, { status: 400, headers });
    const store = await getStore();
    const limit = await store.consumeLimit(`signin:${requestBucket(request, process.env.SESSION_SECRET!)}`, 10, 15 * 60);
    if (!limit.allowed) return NextResponse.json({ error: 'Too many sign-in attempts. Please try again later.' }, { status: 429, headers: { ...headers, 'Retry-After': String(limit.retryAfter) } });
    if (!passwordMatches(input.password, process.env)) return NextResponse.json({ error: 'That password is not correct. Please try again.' }, { status: 401, headers });
    const response = NextResponse.json({ ok: true }, { headers });
    response.cookies.set(SESSION_COOKIE, createSession(process.env), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_SECONDS });
    return response;
  } catch {
    return NextResponse.json({ error: 'Sign-in is temporarily unavailable. The workspace owner can check deployment readiness.' }, { status: 503, headers });
  }
}
