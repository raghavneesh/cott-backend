/**
 * Google OAuth utility functions
 * Handles Google OAuth flow for mobile app authorization code exchange
 */

import { google } from 'googleapis';
import type { IGoogleUserInfo } from '@/types/auth.types';

/**
 * Exchange Google authorization code for user information
 * 
 * Supports two OAuth flows:
 * 1. Mobile Native Flow (React Native Google Sign-In SDK)
 *    - No redirect URI needed (handled by SDK)
 *    - Pass redirectUri as undefined or empty string
 * 
 * 2. Web/Manual OAuth Flow
 *    - Requires redirect URI to match authorization request
 *    - Common values: 'postmessage', custom scheme, or callback URL
 * 
 * @param code - Authorization code from Google OAuth
 * @param redirectUri - Optional redirect URI. 
 *                      - undefined/null: Mobile native flow (most common)
 *                      - 'postmessage': Web/OAuth Playground testing
 *                      - Custom value: Manual OAuth flow
 * @returns Google user information
 */
export async function exchangeCodeForUserInfo(
  code: string,
  redirectUri?: string | null
): Promise<IGoogleUserInfo> {
  try {
    // Validate required environment variables
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      throw new Error('Google OAuth credentials are not configured');
    }

    // Create OAuth2 client
    // For mobile native flow, don't pass redirect URI (or pass undefined)
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
      // Note: No redirect URI for mobile native flow
    );

    // Exchange authorization code for access token
    // For mobile native apps using Google Sign-In SDK, redirect_uri is not needed
    const tokenRequest: { code: string; redirect_uri?: string } = { code };
    
    // Only include redirect_uri if explicitly provided
    // Mobile native flow doesn't need it
    if (redirectUri) {
      tokenRequest.redirect_uri = redirectUri;
    } else if (process.env.GOOGLE_REDIRECT_URI) {
      // Fall back to env variable if set (for web testing)
      tokenRequest.redirect_uri = process.env.GOOGLE_REDIRECT_URI;
    }
    
    const { tokens } = await oauth2Client.getToken(tokenRequest);
    
    if (!tokens.access_token) {
      throw new Error('Failed to obtain access token from Google');
    }

    // Set credentials on the client
    oauth2Client.setCredentials(tokens);

    // Get user information from Google
    const oauth2 = google.oauth2({
      auth: oauth2Client,
      version: 'v2',
    });

    const { data } = await oauth2.userinfo.get();

    // Validate Google user ID
    if (!data.id) {
      throw new Error('Google user ID not provided');
    }

    // Validate email - CRITICAL for authentication
    if (!data.email) {
      throw new Error('Email not provided by Google. User may have denied email permission.');
    }

    // Validate email format (basic check)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      throw new Error('Invalid email format received from Google');
    }

    // Check if email is verified by Google
    // This is important for security - unverified emails can be changed
    if (!data.verified_email) {
      throw new Error('Email not verified by Google. Only verified emails are allowed.');
    }

    // Validate name (fallback to email if not provided)
    const userName = data.name || data.email.split('@')[0] || 'User';

    // Return user information
    return {
      id: data.id,
      email: data.email,
      verified_email: data.verified_email,
      name: userName,
      given_name: data.given_name || '',
      family_name: data.family_name || '',
      picture: data.picture || '',
      locale: data.locale || 'en',
    };
  } catch (error) {
    console.error('Error exchanging Google authorization code:', error);
    
    // If it's already our custom error message, preserve it
    if (error instanceof Error) {
      // Check if it's one of our validation errors
      if (
        error.message.includes('Email not provided') ||
        error.message.includes('Email not verified') ||
        error.message.includes('Invalid email format') ||
        error.message.includes('Google user ID not provided')
      ) {
        throw error; // Preserve the specific error message
      }
    }
    
    // Generic error for other cases (network, auth failures, etc.)
    throw new Error('Failed to authenticate with Google');
  }
}

/**
 * Verify Google ID token (alternative method if mobile sends ID token instead of code)
 * @param idToken - Google ID token
 * @returns Google user information
 */
export async function verifyGoogleIdToken(idToken: string): Promise<IGoogleUserInfo> {
  try {
    // Validate required environment variables
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error('GOOGLE_CLIENT_ID environment variable is not defined');
    }

    // Create OAuth2 client
    const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID);

    // Verify the ID token
    const ticket = await oauth2Client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      throw new Error('Invalid ID token payload');
    }

    // Return user information from token payload
    return {
      id: payload.sub,
      email: payload.email || '',
      verified_email: payload.email_verified || false,
      name: payload.name || '',
      given_name: payload.given_name || '',
      family_name: payload.family_name || '',
      picture: payload.picture || '',
      locale: payload.locale || 'en',
    };
  } catch (error) {
    console.error('Error verifying Google ID token:', error);
    throw new Error('Failed to verify Google ID token');
  }
}

