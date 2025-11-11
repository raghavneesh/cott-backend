/**
 * RetailerProfile Model
 * Stores retailer-specific business information
 * Each retailer user has one associated profile
 */

import mongoose, { Schema, Model } from 'mongoose';
import type { IRetailerProfileDocument } from '@/types/user.types';

// Define RetailerProfile schema with validation
const retailerProfileSchema = new Schema(
  {
    // Reference to the User document
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
      index: true,
    },
    // Business name of the retailer
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      minlength: [1, 'Business name cannot be empty'],
      maxlength: [255, 'Business name cannot exceed 255 characters'],
    },
    // Business address
    address: {
      type: String,
      trim: true,
      maxlength: [500, 'Address cannot exceed 500 characters'],
    },
    // Contact phone number
    phone: {
      type: String,
      trim: true,
      maxlength: [50, 'Phone cannot exceed 50 characters'],
    },
    // Unique slug for URL generation (e.g., /retailer/[slug])
    // Used for QR codes and public retailer pages
    uniqueSlug: {
      type: String,
      required: [true, 'Unique slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'],
      minlength: [3, 'Slug must be at least 3 characters'],
      maxlength: [100, 'Slug cannot exceed 100 characters'],
    },
  },
  {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true,
  }
);

// Create indexes for faster queries
retailerProfileSchema.index({ uniqueSlug: 1 });
retailerProfileSchema.index({ userId: 1 });

// Ensure only one model instance is created (important for Next.js hot reload)
const RetailerProfile: Model<IRetailerProfileDocument> =
  mongoose.models.RetailerProfile ||
  mongoose.model<IRetailerProfileDocument>('RetailerProfile', retailerProfileSchema);

export default RetailerProfile;

