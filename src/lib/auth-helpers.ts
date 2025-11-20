/**
 * Authentication Helper Functions
 * Utilities for working with authenticated requests in protected routes
 */

import { NextRequest } from 'next/server';

/**
 * Get authenticated user ID from request
 * 
 * This function extracts the user ID that was set by middleware
 * after verifying the JWT token.
 * 
 * Usage in protected routes:
 * ```typescript
 * const userId = getAuthenticatedUserId(request);
 * if (!userId) {
 *   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 * }
 * ```
 * 
 * @param request - Next.js request object
 * @returns User ID string or null if not authenticated
 */
export function getAuthenticatedUserId(request: NextRequest): string | null {
  // Get user ID from header set by middleware
  const userId = request.headers.get('x-user-id');
  return userId;
}

/**
 * Verify request is authenticated
 * 
 * Throws an error if the request is not authenticated.
 * Use this for routes that should never receive unauthenticated requests.
 * 
 * Usage:
 * ```typescript
 * const userId = requireAuthentication(request);
 * // If we get here, userId is guaranteed to exist
 * ```
 * 
 * @param request - Next.js request object
 * @returns User ID string (throws if not authenticated)
 * @throws Error if not authenticated
 */
export function requireAuthentication(request: NextRequest): string {
  const userId = getAuthenticatedUserId(request);
  
  if (!userId) {
    throw new Error('User not authenticated. Ensure route is protected by middleware.');
  }
  
  return userId;
}

/**
 * Get authenticated user type from request
 * 
 * This function extracts the user type that was set by middleware
 * after verifying the JWT token.
 * 
 * Usage in protected routes:
 * ```typescript
 * const userType = getAuthenticatedUserType(request);
 * if (userType === 'admin') {
 *   // Admin-only logic
 * }
 * ```
 * 
 * @param request - Next.js request object
 * @returns User type string or null if not authenticated
 */
export function getAuthenticatedUserType(request: NextRequest): 'regular' | 'retailer' | 'admin' | null {
  // Get user type from header set by middleware
  const userType = request.headers.get('x-user-type');
  if (userType === 'regular' || userType === 'retailer' || userType === 'admin') {
    return userType;
  }
  return null;
}

/**
 * Verify request is authenticated and user is an admin
 * 
 * Throws an error if the request is not authenticated or user is not an admin.
 * Use this for admin-only routes.
 * 
 * Usage:
 * ```typescript
 * const userId = requireAdmin(request);
 * // If we get here, userId is guaranteed to exist and user is admin
 * ```
 * 
 * @param request - Next.js request object
 * @returns User ID string (throws if not authenticated or not admin)
 * @throws Error if not authenticated or not admin
 */
export function requireAdmin(request: NextRequest): string {
  const userId = requireAuthentication(request);
  const userType = getAuthenticatedUserType(request);
  
  if (userType !== 'admin') {
    throw new Error('Admin access required. User is not an admin.');
  }
  
  return userId;
}

