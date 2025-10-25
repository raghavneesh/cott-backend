/**
 * Next.js Middleware
 * Handles authentication and route protection
 * Runs before every request to protected routes
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/jwt';

// Define which routes require authentication
const protectedRoutes = ['/dashboard'];

// Define which API routes require authentication
const protectedApiRoutes = ['/api/auth/me'];

/**
 * Middleware function
 * Runs on every request to check authentication
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the current route is protected
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  const isProtectedApiRoute = protectedApiRoutes.some((route) =>
    pathname.startsWith(route)
  );

  // Handle protected frontend routes
  if (isProtectedRoute) {
    // For frontend routes, check if user has a valid token in cookie or localStorage
    // Since we can't access localStorage in middleware, we'll rely on client-side protection
    // Or use cookies for web authentication
    
    // For now, allow access (will be protected client-side)
    // In production, implement cookie-based auth for web
    return NextResponse.next();
  }

  // Handle protected API routes
  if (isProtectedApiRoute) {
    // Extract and verify JWT token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Token is valid, allow request to proceed
    // We could attach user info to headers here if needed
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Allow all other routes
  return NextResponse.next();
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    // Match all routes except static files and images
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};

