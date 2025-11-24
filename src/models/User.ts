/**
 * User Model
 * Stores public user information that is safe to send via API
 */

import mongoose, { Schema, Model } from "mongoose";
import type { IUserDocument } from "@/types/user.types";

// Define AttachedRetailer sub-schema (embedded within User)
// Stores retailer reference with metadata like lastUsed for sorting
// Note: Index is defined at the schema level, not here to avoid duplicates
const attachedRetailerSchema = new Schema(
  {
    retailerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Retailer ID is required"],
      // Removed index: true - index is defined at schema level to avoid duplicates
    },
    // Timestamp when retailer was first attached to user account
    attachedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    // Timestamp when retailer was last used (e.g., when a list was assigned)
    // Used for sorting retailers by most recently used
    lastUsed: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    _id: false, // Disable _id for embedded documents
  }
);

// Define User schema with validation
const userSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [1, "Name cannot be empty"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    picture: {
      type: String,
      trim: true,
    },
    // User type: regular user, retailer, or admin
    userType: {
      type: String,
      enum: {
        values: ["regular", "retailer", "admin"],
        message: "User type must be regular, retailer, or admin",
      },
      default: "regular",
      // Removed index: true - index is defined at schema level to avoid duplicates
    },
    // Reference to RetailerProfile (only for retailer users)
    // Note: Made optional in schema but should be set for all retailer users
    // Validation is handled in application logic (registration endpoint)
    retailerProfileId: {
      type: Schema.Types.ObjectId,
      ref: "RetailerProfile",
    },
    // Array of attached retailers with metadata
    // Only applicable for regular users
    // Allows users to maintain a list of retailers they work with
    // Includes metadata like lastUsed for sorting by most recently used
    attachedRetailers: {
      type: [attachedRetailerSchema],
      default: [],
    },
  },
  {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true,
  }
);

// Create indexes for faster queries
// Note: email already has unique: true which automatically creates an index,
// so we don't need to define it explicitly here
userSchema.index({ userType: 1 });
userSchema.index({ retailerProfileId: 1 });
userSchema.index({ "attachedRetailers.retailerId": 1 });

// Ensure only one model instance is created (important for Next.js hot reload)
const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", userSchema);

export default User;
