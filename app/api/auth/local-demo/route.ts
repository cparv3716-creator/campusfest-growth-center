import { NextResponse } from 'next/server';
import { accessConfigured, createSession, requestFromSameOrigin, SESSION_COOKIE, SESSION_SECONDS } from '../../../../src/access.mjs';
import { getStore, storageMode } from '../../../../lib/server/database';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  // A remote DATABASE_URL always selects Neon and therefore cannot use this route.
  // NODE_ENV=production and every Vercel runtime also fail this guard.
  if (storageMode() !== 'local') return new Response(null, { status: 404 });
  if (!requestFromSameOrigin(request)) return NextResponse.json({ error: 'This request came from a different site.' }, { status: 403 });
  if (!accessConfigured(process.env)) return NextResponse.json({ error: 'Local preview access is not configured.' }, { status: 503 });
  try {
    await (await getStore()).health();
    const response = NextResponse.json({ ok: true, mode: 'local' }, { headers: { 'Cache-Control': 'no-store' } });
    response.cookies.set(SESSION_COOKIE, createSession(process.env), { httpOnly: true, secure: false, sameSite: 'lax', path: '/', maxAge: SESSION_SECONDS });
    return response;
  } catch {
    return NextResponse.json({ error: 'The local preview database could not be opened.' }, { status: 503 });
  }
}
