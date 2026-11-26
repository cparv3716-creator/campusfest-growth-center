import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, validSession } from './src/access.mjs';

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (['/login', '/api/auth/login', '/api/auth/local-demo', '/api/auth/logout', '/api/health', '/favicon.svg'].includes(path)) return NextResponse.next();
  if (validSession(request.cookies.get(SESSION_COOKIE)?.value, process.env)) return NextResponse.next();
  if (path.startsWith('/api/')) return NextResponse.json({ error: 'Sign in to access this workspace.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const target = new URL('/login', request.url);
  return NextResponse.redirect(target);
}

export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };
