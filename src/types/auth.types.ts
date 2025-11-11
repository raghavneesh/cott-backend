/**
 * Authentication type definitions
 * Defines structures for auth requests, responses, and JWT payloads
 */

import type { IUser } from './user.types';

// JWT payload structure
export interface IJWTPayload {
  userId: string;
  iat?: number; // Issued at
  exp?: number; // Expiration
}

// Google OAuth authorization code request
export interface IGoogleAuthRequest {
  code: string;
  redirectUri?: string; // Optional: redirect URI used when obtaining the code
}

// Google OAuth token response
export interface IGoogleAuthResponse {
  success: boolean;
  token?: string;
  user?: IUser;
  error?: string;
}

// Verify token response
export interface IVerifyTokenResponse {
  success: boolean;
  user?: IUser;
  error?: string;
}

// Google user info from Google API
export interface IGoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

// Retailer registration request
export interface IRetailerRegisterRequest {
  email: string;
  password: string;
  name: string;
  businessName: string;
  address?: string;
  phone?: string;
  uniqueSlug: string;
}

// Retailer login request
export interface IRetailerLoginRequest {
  email: string;
  password: string;
}

// Retailer auth response
export interface IRetailerAuthResponse {
  success: boolean;
  token?: string;
  user?: IUser;
  error?: string;
}

