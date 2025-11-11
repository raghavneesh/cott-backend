/**
 * Retailer Helper Functions
 * Utilities for working with retailer users and their profiles
 */

import User from '@/models/User';
import RetailerProfile from '@/models/RetailerProfile';
import List from '@/models/List';
import type { IRetailerProfile } from '@/types/user.types';

/**
 * Check if a user is a retailer
 * @param userId - The user ID to check
 * @returns Promise<boolean> - True if user is a retailer, false otherwise
 */
export async function isRetailer(userId: string): Promise<boolean> {
  try {
    const user = await User.findOne({ _id: userId, userType: 'retailer' }).lean();
    return !!user;
  } catch (error) {
    console.error('Error checking if user is retailer:', error);
    return false;
  }
}

/**
 * Get retailer profile for a user
 * @param userId - The retailer user ID
 * @returns Promise<IRetailerProfile | null> - Retailer profile or null if not found
 */
export async function getRetailerProfile(userId: string): Promise<IRetailerProfile | null> {
  try {
    // First verify user is a retailer
    const user = await User.findOne({ _id: userId, userType: 'retailer' }).lean();
    
    if (!user || !user.retailerProfileId) {
      return null;
    }

    // Get retailer profile
    const profile = await RetailerProfile.findById(user.retailerProfileId).lean();

    if (!profile) {
      return null;
    }

    return {
      _id: profile._id.toString(),
      userId: profile.userId.toString(),
      businessName: profile.businessName,
      address: profile.address,
      phone: profile.phone,
      uniqueSlug: profile.uniqueSlug,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  } catch (error) {
    console.error('Error getting retailer profile:', error);
    return null;
  }
}

/**
 * Get retailer profile by unique slug
 * @param slug - The unique slug to search for
 * @returns Promise<IRetailerProfile | null> - Retailer profile or null if not found
 */
export async function getRetailerProfileBySlug(slug: string): Promise<IRetailerProfile | null> {
  try {
    const profile = await RetailerProfile.findOne({ uniqueSlug: slug.toLowerCase() }).lean();

    if (!profile) {
      return null;
    }

    return {
      _id: profile._id.toString(),
      userId: profile.userId.toString(),
      businessName: profile.businessName,
      address: profile.address,
      phone: profile.phone,
      uniqueSlug: profile.uniqueSlug,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  } catch (error) {
    console.error('Error getting retailer profile by slug:', error);
    return null;
  }
}

/**
 * Validate that a retailer has access to a specific list
 * @param listId - The list ID to check
 * @param retailerId - The retailer user ID
 * @returns Promise<boolean> - True if retailer has access, false otherwise
 */
export async function validateRetailerAccess(listId: string, retailerId: string): Promise<boolean> {
  try {
    // First verify user is a retailer
    const isRetailerUser = await isRetailer(retailerId);
    if (!isRetailerUser) {
      return false;
    }

    // Check if list is assigned to this retailer
    const list = await List.findOne({
      _id: listId,
      assignedRetailerId: retailerId,
    }).lean();

    return !!list;
  } catch (error) {
    console.error('Error validating retailer access:', error);
    return false;
  }
}

/**
 * Get retailer user ID from slug or ID
 * @param identifier - Retailer slug or user ID
 * @returns Promise<string | null> - Retailer user ID or null if not found
 */
export async function getRetailerUserId(identifier: string): Promise<string | null> {
  try {
    // Try to find by slug first
    const profile = await RetailerProfile.findOne({ uniqueSlug: identifier.toLowerCase() }).lean();
    
    if (profile) {
      return profile.userId.toString();
    }

    // If not found by slug, check if identifier is a user ID and if that user is a retailer
    const user = await User.findOne({ _id: identifier, userType: 'retailer' }).lean();
    
    if (user) {
      return user._id.toString();
    }

    return null;
  } catch (error) {
    console.error('Error getting retailer user ID:', error);
    return null;
  }
}

