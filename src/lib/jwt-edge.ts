/**
 * JWT utilities for Edge Runtime (Middleware)
 * Uses `jose` library which is compatible with Edge Runtime
 * 
 * Note: Regular API routes should use jwt.ts (jsonwebtoken)
 * Only middleware needs these Edge-compatible functions
 */

import { jwtVerify, SignJWT } from 'jose';
import type { IJWTPayload } from '@/types/auth.types';

/**
 * Get JWT secret as Uint8Array (required by jose)
 */
function getJWTSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not defined');
  }
  return new TextEncoder().encode(secret);
}

/**
 * Generate a JWT token (Edge Runtime compatible)
 * Use this in API routes that run in Edge Runtime
 * For Node.js runtime routes, use jwt.ts instead
 * 
 * @param userId - The user's unique identifier
 * @param userType - The user's type (regular, retailer, or admin)
 * @returns Signed JWT token string
 */
export async function generateTokenEdge(userId: string, userType: 'regular' | 'retailer' | 'admin'): Promise<string> {
  const secret = getJWTSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  
  // Convert expiration to seconds
  const expirationSeconds = parseExpiration(expiresIn);
  
  const token = await new SignJWT({ userId, userType })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expirationSeconds)
    .sign(secret);
  
  return token;
}

/**
 * Verify a JWT token (Edge Runtime compatible)
 * This is the main function to use in middleware
 * 
 * @param token - The JWT token to verify
 * @returns Decoded JWT payload or null if invalid
 */
export async function verifyTokenEdge(token: string): Promise<IJWTPayload | null> {
  try {
    const secret = getJWTSecret();
    
    // Verify and decode the token
    const { payload } = await jwtVerify(token, secret);
    
    return {
      userId: payload.userId as string,
      userType: payload.userType as 'regular' | 'retailer' | 'admin',
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch (error) {
    // Token is invalid, expired, or malformed
    console.error('[JWT Edge] Verification failed:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}

/**
 * Extract JWT token from Authorization header
 * @param authHeader - The Authorization header value
 * @returns Extracted token or null if not found
 */
export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader) {
    return null;
  }

  // Expected format: "Bearer <token>"
  const parts = authHeader.split(' ');
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1] || null;
}

/**
 * Parse expiration string to seconds
 * Supports: "7d", "24h", "60m", "3600s", or just number
 */
function parseExpiration(expiration: string): number {
  const value = parseInt(expiration);
  const unit = expiration.slice(-1);
  
  switch (unit) {
    case 'd': return value * 24 * 60 * 60;
    case 'h': return value * 60 * 60;
    case 'm': return value * 60;
    case 's': return value;
    default: return parseInt(expiration); // Assume seconds
  }
}

