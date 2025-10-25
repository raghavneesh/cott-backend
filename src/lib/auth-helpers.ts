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

