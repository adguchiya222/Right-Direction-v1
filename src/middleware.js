import { NextResponse } from 'next/server';

export function middleware(request) {
  const { pathname } = request.nextUrl;

  const publicPaths = ['/login', '/register', '/verify', '/api/auth', '/api/uploads', '/api/prayer-times', '/_next', '/favicon', '/icons', '/images'];
  const isPublic = publicPaths.some(p => pathname.startsWith(p));

  if (isPublic || pathname === '/') return NextResponse.next();

  // For API routes, let the route handler do its own auth via getAuthUser()
  // The Authorization: Bearer header is checked inside each route handler
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // For page routes, check cookie OR header for redirect purposes
  const token = request.cookies.get('rd_token')?.value || request.headers.get('authorization')?.replace('Bearer ', '');

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|images).*)'],
};
