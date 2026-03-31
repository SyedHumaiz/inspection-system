import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  const token = request.cookies.get('token');
  const role = request.cookies.get('userRole')?.value;
  const isAuthPage = request.nextUrl.pathname.startsWith('/auth/login') || 
                     request.nextUrl.pathname.startsWith('/auth/signup');
  const isDashboardPage = request.nextUrl.pathname.startsWith('/dashboard');

  // If already authenticated and trying to access login/signup, redirect to dashboard
  if (isAuthPage && token) {
    if (role === 'admin') return NextResponse.redirect(new URL('/dashboard/admin', request.url));
    if (role === 'manager') return NextResponse.redirect(new URL('/dashboard/manager/select-project', request.url));
    if (role === 'user') return NextResponse.redirect(new URL('/dashboard/user', request.url));
    
    // Fallback if role is not found in cookie
    return NextResponse.redirect(new URL('/dashboard/admin', request.url));
  }

  // If not authenticated and trying to access dashboard, redirect to login
  if (isDashboardPage && !token) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/auth/:path*',
    '/'
  ],
};
