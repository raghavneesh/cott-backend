/**
 * Password Utility Functions
 * Handles password hashing and verification using bcrypt
 */

import bcrypt from 'bcryptjs';

/**
 * Hash a password using bcrypt
 * @param password - Plain text password to hash
 * @returns Promise<string> - Hashed password
 */
export async function hashPassword(password: string): Promise<string> {
  // Validate password is provided
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  // Validate password length (minimum 8 characters)
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long');
  }

  // Hash password with bcrypt (10 rounds is a good balance of security and performance)
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  return hashedPassword;
}

/**
 * Compare a plain text password with a hashed password
 * @param password - Plain text password to verify
 * @param hash - Hashed password to compare against
 * @returns Promise<boolean> - True if passwords match, false otherwise
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  // Validate inputs
  if (!password || typeof password !== 'string') {
    return false;
  }

  if (!hash || typeof hash !== 'string') {
    return false;
  }

  // Compare password with hash
  const isMatch = await bcrypt.compare(password, hash);

  return isMatch;
}

