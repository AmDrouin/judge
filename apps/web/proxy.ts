import { NextResponse, type NextRequest } from 'next/server';

/**
 * Forwards /auth/* (Better Auth) to the API at request time, so the browser
 * only ever talks to this origin and the session cookie is set here.
 * Done in the proxy rather than in next.config `rewrites`, which are frozen
 * at build time: the same image must work with any API_URL.
 */
export function proxy(request: NextRequest) {
  const target = new URL(
    request.nextUrl.pathname + request.nextUrl.search,
    process.env.API_URL ?? 'http://localhost:3000',
  );
  return NextResponse.rewrite(target);
}

export const config = { matcher: '/auth/:path*' };
