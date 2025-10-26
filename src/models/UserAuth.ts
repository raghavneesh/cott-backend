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
    // Google user ID from OAuth
    googleId: {
      type: String,
      required: [true, 'Google ID is required'],
      unique: true,
    },
    // Google refresh token (encrypted/hashed before storage)
    refreshToken: {
      type: String,
      select: false, // Don't include by default in queries
    },
    // OAuth provider (currently only Google)
    provider: {
      type: String,
      required: true,
      enum: ['google'],
      default: 'google',
    },
  },
  {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true,
  }
);

// Create indexes for faster queries
userAuthSchema.index({ userId: 1 });
userAuthSchema.index({ googleId: 1 });

// Ensure only one model instance is created (important for Next.js hot reload)
const UserAuth: Model<IUserAuthDocument> =
  mongoose.models.UserAuth ||
  mongoose.model<IUserAuthDocument>('UserAuth', userAuthSchema);

export default UserAuth;

