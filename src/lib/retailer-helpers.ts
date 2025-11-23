/**
 * Retailer Helper Functions
 * Utilities for working with retailer users and their profiles
 */

import User from "@/models/User";
import RetailerProfile from "@/models/RetailerProfile";
import List from "@/models/List";
import type { IRetailerProfile } from "@/types/user.types";

/**
 * Check if a user is a retailer
 * @param userId - The user ID to check
 * @returns Promise<boolean> - True if user is a retailer, false otherwise
 */
export async function isRetailer(userId: string): Promise<boolean> {
  try {
    const user = await User.findOne({
      _id: userId,
      userType: "retailer",
    }).lean();
    return !!user;
  } catch (error) {
    console.error("Error checking if user is retailer:", error);
    return false;
  }
}

/**
 * Get retailer profile for a user
 * @param userId - The retailer user ID
 * @returns Promise<IRetailerProfile | null> - Retailer profile or null if not found
 */
export async function getRetailerProfile(
  userId: string
): Promise<IRetailerProfile | null> {
  try {
    // First verify user is a retailer
    const user = await User.findOne({
      _id: userId,
      userType: "retailer",
    }).lean();

    if (!user || !user.retailerProfileId) {
      return null;
    }

    // Get retailer profile
    const profile = await RetailerProfile.findById(
      user.retailerProfileId
    ).lean();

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
      isApproved: profile.isApproved || false,
      approvedAt: profile.approvedAt || undefined,
      approvedBy: profile.approvedBy?.toString() || undefined,
      isActive: profile.isActive || false,
      inactivatedAt: profile.inactivatedAt || undefined,
      inactivatedBy: profile.inactivatedBy?.toString() || undefined,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  } catch (error) {
    console.error("Error getting retailer profile:", error);
    return null;
  }
}

/**
 * Get retailer profile by unique slug
 * @param slug - The unique slug to search for
 * @returns Promise<IRetailerProfile | null> - Retailer profile or null if not found
 */
export async function getRetailerProfileBySlug(
  slug: string
): Promise<IRetailerProfile | null> {
  try {
    const profile = await RetailerProfile.findOne({
      uniqueSlug: slug.toLowerCase(),
    }).lean();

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
      isApproved: profile.isApproved || false,
      approvedAt: profile.approvedAt || undefined,
      approvedBy: profile.approvedBy?.toString() || undefined,
      isActive: profile.isActive || false,
      inactivatedAt: profile.inactivatedAt || undefined,
      inactivatedBy: profile.inactivatedBy?.toString() || undefined,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  } catch (error) {
    console.error("Error getting retailer profile by slug:", error);
    return null;
  }
}

/**
 * Validate that a retailer has access to a specific list
 * @param listId - The list ID to check
 * @param retailerId - The retailer user ID
 * @returns Promise<boolean> - True if retailer has access, false otherwise
 */
export async function validateRetailerAccess(
  listId: string,
  retailerId: string
): Promise<boolean> {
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
    console.error("Error validating retailer access:", error);
    return false;
  }
}

/**
 * Get retailer user ID from slug or ID
 * @param identifier - Retailer slug or user ID
 * @returns Promise<string | null> - Retailer user ID or null if not found
 */
export async function getRetailerUserId(
  identifier: string
): Promise<string | null> {
  try {
    // Try to find by slug first
    const profile = await RetailerProfile.findOne({
      uniqueSlug: identifier.toLowerCase(),
    }).lean();

    if (profile) {
      return profile.userId.toString();
    }

    // If not found by slug, check if identifier is a user ID and if that user is a retailer
    const user = await User.findOne({
      _id: identifier,
      userType: "retailer",
    }).lean();

    if (user) {
      return user._id.toString();
    }

    return null;
  } catch (error) {
    console.error("Error getting retailer user ID:", error);
    return null;
  }
}

/**
 * Check if a retailer is attached to a user's account
 * @param userId - The user ID to check
 * @param retailerId - The retailer user ID to check
 * @returns Promise<boolean> - True if retailer is attached, false otherwise
 */
export async function isRetailerAttached(
  userId: string,
  retailerId: string
): Promise<boolean> {
  try {
    // Find user and check if retailer ID is in attachedRetailers array
    // Check the retailerId field within the attachedRetailers objects
    const user = await User.findOne({
      _id: userId,
      "attachedRetailers.retailerId": retailerId,
    }).lean();

    return !!user;
  } catch (error) {
    console.error("Error checking if retailer is attached:", error);
    return false;
  }
}

/**
 * Get all retailers attached to a user's account
 * Returns retailers sorted by lastUsed (most recently used first)
 * @param userId - The user ID to get attached retailers for
 * @returns Promise<Array<{ user: IUser; profile: IRetailerProfile | null; metadata: { attachedAt: Date; lastUsed: Date } }>> - Array of attached retailers with their profiles and metadata
 */
export async function getAttachedRetailers(
  userId: string
): Promise<
  Array<{
    user: any;
    profile: IRetailerProfile | null;
    metadata: { attachedAt: Date; lastUsed: Date };
  }>
> {
  try {
    // Find user with attached retailers populated
    const user = await User.findById(userId)
      .populate({
        path: "attachedRetailers.retailerId",
        match: { userType: "retailer" },
        select:
          "_id email name picture userType retailerProfileId createdAt updatedAt",
      })
      .lean();

    if (
      !user ||
      !user.attachedRetailers ||
      user.attachedRetailers.length === 0
    ) {
      return [];
    }

    // Get profiles for each retailer and include metadata
    const retailersWithProfiles = await Promise.all(
      (user.attachedRetailers as any[]).map(async (attachedRetailer: any) => {
        const retailer = attachedRetailer.retailerId;

        // Skip if retailer was not found (e.g., deleted retailer)
        if (!retailer) {
          return null;
        }

        const profile = retailer.retailerProfileId
          ? await RetailerProfile.findById(retailer.retailerProfileId).lean()
          : null;

        return {
          user: {
            _id: retailer._id.toString(),
            email: retailer.email,
            name: retailer.name,
            picture: retailer.picture,
            userType: retailer.userType,
            retailerProfileId: retailer.retailerProfileId?.toString(),
            createdAt: retailer.createdAt,
            updatedAt: retailer.updatedAt,
          },
          profile: profile
            ? {
                _id: profile._id.toString(),
                userId: profile.userId.toString(),
                businessName: profile.businessName,
                address: profile.address,
                phone: profile.phone,
                uniqueSlug: profile.uniqueSlug,
                isApproved: profile.isApproved || false,
                approvedAt: profile.approvedAt || undefined,
                approvedBy: profile.approvedBy?.toString() || undefined,
                isActive: profile.isActive || false,
                inactivatedAt: profile.inactivatedAt || undefined,
                inactivatedBy: profile.inactivatedBy?.toString() || undefined,
                createdAt: profile.createdAt,
                updatedAt: profile.updatedAt,
              }
            : null,
          metadata: {
            attachedAt: attachedRetailer.attachedAt,
            lastUsed: attachedRetailer.lastUsed,
          },
        };
      })
    );

    // Filter out null entries (deleted retailers) and retailers that are not approved and active
    // Only show approved AND active retailers in the attached retailers list
    const validRetailers = retailersWithProfiles.filter((item) => {
      if (!item) return false;

      // Filter out retailers that are not approved or not active
      if (!item.profile) return false;

      const isApproved = item.profile.isApproved || false;
      const isActive = item.profile.isActive || false;

      // Only include retailers that are both approved AND active
      return isApproved && isActive;
    }) as Array<{
      user: any;
      profile: IRetailerProfile | null;
      metadata: { attachedAt: Date; lastUsed: Date };
    }>;

    // Sort by lastUsed descending (most recently used first)
    validRetailers.sort((a, b) => {
      return (
        new Date(b.metadata.lastUsed).getTime() -
        new Date(a.metadata.lastUsed).getTime()
      );
    });

    return validRetailers;
  } catch (error) {
    console.error("Error getting attached retailers:", error);
    return [];
  }
}

/**
 * Update the lastUsed timestamp for an attached retailer
 * Called when a list is assigned to a retailer
 * @param userId - The user ID
 * @param retailerId - The retailer user ID
 * @returns Promise<boolean> - True if updated successfully, false otherwise
 */
export async function updateRetailerLastUsed(
  userId: string,
  retailerId: string
): Promise<boolean> {
  try {
    // Update the lastUsed field for the specific retailer in attachedRetailers array
    const result = await User.updateOne(
      {
        _id: userId,
        "attachedRetailers.retailerId": retailerId,
      },
      {
        $set: {
          "attachedRetailers.$.lastUsed": new Date(),
        },
      }
    );

    return result.modifiedCount > 0;
  } catch (error) {
    console.error("Error updating retailer lastUsed:", error);
    return false;
  }
}

/**
 * Check if a retailer is approved and active
 * @param retailerId - The retailer user ID
 * @returns Promise<boolean> - True if retailer is approved and active, false otherwise
 */
export async function isRetailerApprovedAndActive(
  retailerId: string
): Promise<boolean> {
  try {
    // First verify user is a retailer
    const user = await User.findOne({
      _id: retailerId,
      userType: "retailer",
    }).lean();

    if (!user || !user.retailerProfileId) {
      return false;
    }

    // Get retailer profile
    const profile = await RetailerProfile.findById(
      user.retailerProfileId
    ).lean();

    if (!profile) {
      return false;
    }

    // Check if retailer is approved AND active
    return (profile.isApproved || false) && (profile.isActive || false);
  } catch (error) {
    console.error("Error checking if retailer is approved and active:", error);
    return false;
  }
}
