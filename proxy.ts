import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/session'

// Optimistic check only: the admin page and its server actions verify the
// session again on the server.
export async function proxy(request: NextRequest) {
  const isAuthenticated = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value
  )
  const { pathname } = request.nextUrl

  if ((pathname.startsWith('/admin') || pathname.startsWith('/preview')) && !isAuthenticated) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (pathname === '/login' && isAuthenticated) {
    return NextResponse.redirect(new URL('/admin', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/preview/:path*', '/login'],
}
