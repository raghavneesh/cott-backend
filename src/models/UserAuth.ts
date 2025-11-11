/**
 * UserAuth Model
 * Stores sensitive authentication data that should NEVER be sent via API
 */

import mongoose, { Schema, Model } from 'mongoose';
import type { IUserAuthDocument } from '@/types/user.types';

// Define UserAuth schema with validation
const userAuthSchema = new Schema<IUserAuthDocument>(
  {
    // Reference to the public User document
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      unique: true,
      ref: 'User',
    },
    // Google user ID from OAuth (required for Google auth, optional for email auth)
    // Note: Made optional in schema but should be set for Google provider
    // Validation is handled in application logic
    googleId: {
      type: String,
      required: false, // Explicitly set to false
      unique: true,
      sparse: true, // Allow multiple null values (for email auth users)
    },
    // Password hash for email/password authentication (required for email auth, optional for Google auth)
    // Note: Made optional in schema but should be set for email provider
    // Validation is handled in application logic
    passwordHash: {
      type: String,
      required: false, // Explicitly set to false
      select: false, // Don't include by default in queries for security
    },
    // Google refresh token (encrypted/hashed before storage)
    refreshToken: {
      type: String,
      select: false, // Don't include by default in queries
    },
    // Authentication provider (Google OAuth or email/password)
    provider: {
      type: String,
      required: [true, 'Provider is required'],
      enum: {
        values: ['google', 'email'],
        message: 'Provider must be either "google" or "email"',
      },
    },
  },
  {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true,
  }
);

// Pre-save validation hook to ensure data integrity
userAuthSchema.pre('save', function(next) {
  // If provider is 'email', ensure passwordHash is set
  if (this.provider === 'email' && !this.passwordHash) {
    return next(new Error('Password hash is required for email authentication'));
  }
  
  // If provider is 'google', ensure googleId is set
  if (this.provider === 'google' && !this.googleId) {
    return next(new Error('Google ID is required for Google authentication'));
  }
  
  next();
});

// Create indexes for faster queries
userAuthSchema.index({ userId: 1 });
userAuthSchema.index({ googleId: 1 });
userAuthSchema.index({ provider: 1 });

// Ensure only one model instance is created (important for Next.js hot reload)
const UserAuth: Model<IUserAuthDocument> =
  mongoose.models.UserAuth ||
  mongoose.model<IUserAuthDocument>('UserAuth', userAuthSchema);

export default UserAuth;

