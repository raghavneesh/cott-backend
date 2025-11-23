/**
 * RetailerProfile Model
 * Stores retailer-specific business information
 * Each retailer user has one associated profile
 */

import mongoose, { Schema, Model } from "mongoose";
import type { IRetailerProfileDocument } from "@/types/user.types";

// Define RetailerProfile schema with validation
const retailerProfileSchema = new Schema(
  {
    // Reference to the User document
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      unique: true,
      // Removed index: true - index is defined at schema level to avoid duplicates
    },
    // Business name of the retailer
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      minlength: [1, "Business name cannot be empty"],
      maxlength: [255, "Business name cannot exceed 255 characters"],
    },
    // Business address
    address: {
      type: String,
      trim: true,
      maxlength: [500, "Address cannot exceed 500 characters"],
    },
    // Contact phone number
    phone: {
      type: String,
      trim: true,
      maxlength: [50, "Phone cannot exceed 50 characters"],
    },
    // Unique slug for URL generation (e.g., /retailer/[slug])
    // Used for QR codes and public retailer pages
    uniqueSlug: {
      type: String,
      required: [true, "Unique slug is required"],
      unique: true, // unique: true creates an index automatically
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9-]+$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
      ],
      minlength: [3, "Slug must be at least 3 characters"],
      maxlength: [100, "Slug cannot exceed 100 characters"],
      // Removed index: true - unique: true already creates an index, and we define it explicitly below
    },
    // Approval status - initial gate for retailer access
    isApproved: {
      type: Boolean,
      default: false,
      required: true,
    },
    // Timestamp when retailer was approved
    approvedAt: {
      type: Date,
      default: null,
    },
    // Admin user who approved the retailer
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // Active status - ongoing status for retailer operations
    isActive: {
      type: Boolean,
      default: false,
      required: true,
    },
    // Timestamp when retailer was marked inactive
    inactivatedAt: {
      type: Date,
      default: null,
    },
    // Admin user who inactivated the retailer
    inactivatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true,
  }
);

// Create indexes for faster queries
// Note: uniqueSlug and userId already have unique: true which automatically creates indexes,
// so we don't need to define them explicitly here

// Ensure only one model instance is created (important for Next.js hot reload)
const RetailerProfile: Model<IRetailerProfileDocument> =
  mongoose.models.RetailerProfile ||
  mongoose.model<IRetailerProfileDocument>(
    "RetailerProfile",
    retailerProfileSchema
  );

export default RetailerProfile;
