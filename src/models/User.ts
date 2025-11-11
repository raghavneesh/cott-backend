/**
 * User Model
 * Stores public user information that is safe to send via API
 */

import mongoose, { Schema, Model } from 'mongoose';
import type { IUserDocument } from '@/types/user.types';

// Define User schema with validation
const userSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [1, 'Name cannot be empty'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    picture: {
      type: String,
      trim: true,
    },
    // User type: regular user or retailer
    userType: {
      type: String,
      enum: {
        values: ['regular', 'retailer'],
        message: 'User type must be regular or retailer',
      },
      default: 'regular',
      index: true,
    },
    // Reference to RetailerProfile (only for retailer users)
    // Note: Made optional in schema but should be set for all retailer users
    // Validation is handled in application logic (registration endpoint)
    retailerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'RetailerProfile',
    },
  },
  {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true,
  }
);

// Create indexes for faster queries
userSchema.index({ email: 1 });
userSchema.index({ userType: 1 });
userSchema.index({ retailerProfileId: 1 });

// Ensure only one model instance is created (important for Next.js hot reload)
const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>('User', userSchema);

export default User;

