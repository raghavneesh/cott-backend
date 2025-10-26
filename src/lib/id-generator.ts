/**
 * ID Generation Utilities
 * Generate unique IDs for list items and sync tokens
 */

import { randomBytes } from 'crypto';

/**
 * Generate a unique ID for list items
 * Uses timestamp + random bytes for uniqueness
 */
export function generateId(): string {
  return `${Date.now()}_${randomBytes(8).toString('hex')}`;
}

/**
 * Generate a unique sync token for tracking sync operations
 * Format: timestamp_randomHex
 */
export function generateSyncToken(): string {
  return `${Date.now()}_${randomBytes(8).toString('hex')}`;
}

/**
 * Generate a shorter ID for internal use
 * Uses random bytes only
 */
export function generateShortId(): string {
  return randomBytes(6).toString('hex');
}
