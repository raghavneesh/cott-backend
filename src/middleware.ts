/**
 * Next.js Middleware
 * Handles authentication and route protection
 * Runs before every request to protected routes
 * 
 * IMPORTANT: Middleware runs in Edge Runtime
 * - Must use Edge-compatible JWT library (jose)
 * - Cannot use Node.js modules like 'crypto'
 * - Uses jwt-edge.ts instead of jwt.ts
 * 
 * How it works:
 * 1. Checks if route is protected (listed in protectedApiRoutes)
 * 2. Extracts JWT token from Authorization header
 * 3. Verifies token validity (using Edge-compatible jose library)
 * 4. Sets x-user-id header with authenticated user ID
 * 5. Protected routes can read x-user-id header (no need to re-verify token)
 * 
 * Special cases:
 * - /api/auth/verify is NOT protected (it's specifically for verifying tokens)
 * - /api/auth/google is NOT protected (it's for initial authentication)
 * - /api/auth/retailer/register is NOT protected (it's for retailer registration)
 * - /api/auth/retailer/login is NOT protected (it's for retailer authentication)
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyTokenEdge, extractTokenFromHeader } from '@/lib/jwt-edge';

// Define which frontend routes require authentication
const protectedRoutes = ['/dashboard'];

// Define which API routes require authentication
// These routes will have x-user-id and x-user-type headers set by middleware
// Note: /api/auth/verify is intentionally NOT included (special case)
// Note: /api/auth/google, /api/auth/login, /api/auth/retailer/register and /api/auth/retailer/login are NOT included (authentication endpoints)
const protectedApiRoutes = [
  '/api/auth/me',
  '/api/lists',
  '/api/sync',
  '/api/retailer', // All retailer API routes require authentication
  '/api/users/retailers',
  '/api/users', // User API routes require authentication
  '/api/admin', // All admin API routes require authentication
  // Add more protected routes here as you build them
  // Example: '/api/posts', '/api/profile', etc.
];

/**
 * Middleware function
 * Runs on every request to check authentication
 * Note: Must be async because Edge Runtime JWT verification is async
 */
export async function middleware(request: NextRequest) {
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
    // Skip authentication for authentication endpoints
    if (
      pathname === '/api/auth/retailer/register' ||
      pathname === '/api/auth/retailer/login' ||
      pathname === '/api/auth/login'
    ) {
      return NextResponse.next();
    }

    console.log('[Middleware] Protected route accessed:', pathname);
    
    // Extract and verify JWT token
    const authHeader = request.headers.get('authorization');
    console.log('[Middleware] Auth header present:', !!authHeader);
    
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      console.log('[Middleware] No token found in header');
      return NextResponse.json(
        { success: false, error: 'No token provided' },
        { status: 401 }
      );
    }

    console.log('[Middleware] Token extracted, verifying with Edge Runtime...');
    
    // Verify token using Edge-compatible function (async!)
    const payload = await verifyTokenEdge(token);

    if (!payload) {
      console.log('[Middleware] Token verification failed');
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    console.log('[Middleware] Token valid, userId:', payload.userId, 'userType:', payload.userType);
    
    // Token is valid, attach user ID and userType to request headers
    // Protected routes can read these headers instead of re-verifying token
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId);
    if (payload.userType) {
      requestHeaders.set('x-user-type', payload.userType);
    }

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

