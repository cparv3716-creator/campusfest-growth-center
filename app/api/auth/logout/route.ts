import { NextResponse } from 'next/server';
import { requestFromSameOrigin, SESSION_COOKIE } from '../../../../src/access.mjs';

export async function POST(request: Request) {
  if (!requestFromSameOrigin(request)) return NextResponse.json({ error: 'This request came from a different site.' }, { status: 403 });
  // Keep the browser on its public origin when Next uses an internal listen URL.
  const response = new NextResponse(null, { status: 303, headers: { Location: '/login' } });
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
