import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  // If the user is trying to access the dashboard
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    // Determine if they have the HTTP-Only cookie 'token'
    const token = request.cookies.get('token');
    
    // If no token exists, they are absolutely not authenticated.
    // Redirect them to the login page immediately.
    if (!token) {
      return NextResponse.redirect(new URL('/auth/login', request.url));
    }
  }
  
  // If the user is trying to access login but already has a token
  if (request.nextUrl.pathname.startsWith('/auth/login')) {
    const token = request.cookies.get('token');
    
    if (token) {
      // By default redirect to admin dashboard; ProtectedRoute will handle role specifics
      return NextResponse.redirect(new URL('/dashboard/admin', request.url));
    }
  }

  // Continue to the intended page
  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/auth/login'
  ],
};
