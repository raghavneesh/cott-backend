/**
 * User type definitions
 * Defines the structure for user data in the application
 */

// Attached retailer metadata
// Stores retailer reference with usage tracking
export interface IAttachedRetailer {
  retailerId: string;
  attachedAt: Date;
  lastUsed: Date;
}

// Public user data - safe to send via API
export interface IUser {
  _id: string;
  email: string;
  name: string;
  picture?: string;
  userType: "regular" | "retailer" | "admin";
  retailerProfileId?: string;
  attachedRetailers?: IAttachedRetailer[];
  createdAt: Date;
  updatedAt: Date;
}

// User document type (for Mongoose)
export interface IUserDocument {
  _id: string;
  email: string;
  name: string;
  picture?: string;
  userType: "regular" | "retailer" | "admin";
  retailerProfileId?: string;
  attachedRetailers?: IAttachedRetailer[];
  createdAt: Date;
  updatedAt: Date;
}

// Retailer profile data - public business information
export interface IRetailerProfile {
  _id: string;
  userId: string;
  businessName: string;
  address?: string;
  phone?: string;
  uniqueSlug: string;
  isApproved: boolean;
  approvedAt?: Date | null;
  approvedBy?: string | null;
  isActive: boolean;
  inactivatedAt?: Date | null;
  inactivatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// Retailer profile document type (for Mongoose)
export interface IRetailerProfileDocument {
  _id: string;
  userId: string;
  businessName: string;
  address?: string;
  phone?: string;
  uniqueSlug: string;
  isApproved: boolean;
  approvedAt?: Date | null;
  approvedBy?: string | null;
  isActive: boolean;
  inactivatedAt?: Date | null;
  inactivatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// Sensitive authentication data - never sent via API
export interface IUserAuth {
  _id: string;
  userId: string; // Reference to User
  googleId?: string; // Optional for email/password users
  passwordHash?: string; // Optional, only for email/password authentication
  refreshToken?: string;
  provider: "google" | "email";
  createdAt: Date;
  updatedAt: Date;
}

// User auth document type (for Mongoose)
export interface IUserAuthDocument {
  _id: string;
  userId: string;
  googleId?: string; // Optional for email/password users
  passwordHash?: string; // Optional, only for email/password authentication
  refreshToken?: string;
  provider: "google" | "email";
  createdAt: Date;
  updatedAt: Date;
}
