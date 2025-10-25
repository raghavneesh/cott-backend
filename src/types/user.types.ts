/**
 * User type definitions
 * Defines the structure for user data in the application
 */

// Public user data - safe to send via API
export interface IUser {
  _id: string;
  email: string;
  name: string;
  picture?: string;
  createdAt: Date;
  updatedAt: Date;
}

// User document type (for Mongoose)
export interface IUserDocument {
  _id: string;
  email: string;
  name: string;
  picture?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Sensitive authentication data - never sent via API
export interface IUserAuth {
  _id: string;
  userId: string; // Reference to User
  googleId: string;
  refreshToken?: string;
  provider: 'google';
  createdAt: Date;
  updatedAt: Date;
}

// User auth document type (for Mongoose)
export interface IUserAuthDocument {
  _id: string;
  userId: string;
  googleId: string;
  refreshToken?: string;
  provider: 'google';
  createdAt: Date;
  updatedAt: Date;
}

