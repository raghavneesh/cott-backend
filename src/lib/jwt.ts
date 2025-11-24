/**
 * JWT utility functions
 * Handles JWT token generation and verification
 */

import jwt from 'jsonwebtoken';
import type { IJWTPayload } from '@/types/auth.types';

/**
 * Generate a JWT token for a user
 * @param userId - The user's unique identifier
 * @param userType - The user's type (regular, retailer, or admin)
 * @returns Signed JWT token string
 */
export function generateToken(userId: string, userType: 'regular' | 'retailer' | 'admin'): string {
  // Validate required environment variables
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not defined');
  }

  // Create JWT payload with user data
  const payload: IJWTPayload = {
    userId,
    userType,
  };

  // Sign and return the token
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  
  const options: jwt.SignOptions = {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  } as jwt.SignOptions;
  
  const token = jwt.sign(payload, secret, options);

  return token;
}

/**
 * Verify a JWT token and extract payload
 * @param token - The JWT token to verify
 * @returns Decoded JWT payload or null if invalid
 */
export function verifyToken(token: string): IJWTPayload | null {
  try {
    // Validate required environment variables
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable is not defined');
    }

    // Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as IJWTPayload;
    
    return decoded;
  } catch (error) {
    // Token is invalid, expired, or malformed
    console.error('JWT verification failed:', error);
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

