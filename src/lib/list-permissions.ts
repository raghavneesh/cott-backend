/**
 * List Permissions Utilities
 * Check and validate list access permissions for users and retailers
 */

import List from '@/models/List';
import { validateRetailerAccess } from '@/lib/retailer-helpers';

/**
 * Check if a user has the required permission for a list
 * Also checks if user is a retailer assigned to the list
 * @param listId - The ID of the list to check
 * @param userId - The ID of the user requesting access
 * @param requiredPermission - The minimum permission level required
 * @returns Promise<boolean> - True if user has permission, false otherwise
 */
export async function checkListPermission(
  listId: string,
  userId: string,
  requiredPermission: 'read' | 'write'
): Promise<boolean> {
  try {
    // Check if user is assigned retailer (retailers have read access)
    const isAssignedRetailer = await validateRetailerAccess(listId, userId);
    if (isAssignedRetailer && requiredPermission === 'read') {
      return true;
    }

    // Check regular user permissions (owner or shared)
    const list = await List.findOne({
      _id: listId,
      $or: [
        { userId }, // Owner has full access
        { 
          'sharedWith': { 
            $elemMatch: { 
              userId, 
              permission: { $in: getPermissionLevels(requiredPermission) } 
            } 
          } 
        }
      ]
    }).lean();

    return !!list;
  } catch (error) {
    console.error('Error checking list permission:', error);
    return false;
  }
}

/**
 * Get permission levels that satisfy the required permission
 * @param requiredPermission - The required permission level
 * @returns Array of permission levels that satisfy the requirement
 */
function getPermissionLevels(requiredPermission: 'read' | 'write'): string[] {
  if (requiredPermission === 'write') {
    return ['write']; // Only write permission satisfies write requirement
  }
  return ['read', 'write']; // Both read and write satisfy read requirement
}

/**
 * Check if a user is the owner of a list
 * @param listId - The ID of the list to check
 * @param userId - The ID of the user to check
 * @returns Promise<boolean> - True if user is owner, false otherwise
 */
export async function isListOwner(listId: string, userId: string): Promise<boolean> {
  try {
    const list = await List.findOne({ _id: listId, userId }).lean();
    return !!list;
  } catch (error) {
    console.error('Error checking list ownership:', error);
    return false;
  }
}

/**
 * Get the permission level a user has for a specific list
 * Also checks if user is a retailer assigned to the list
 * @param listId - The ID of the list to check
 * @param userId - The ID of the user to check
 * @returns Promise<'owner' | 'write' | 'read' | 'retailer' | null> - Permission level or null if no access
 */
export async function getUserListPermission(
  listId: string,
  userId: string
): Promise<'owner' | 'write' | 'read' | 'retailer' | null> {
  try {
    // Check if user is assigned retailer
    const isAssignedRetailer = await validateRetailerAccess(listId, userId);
    if (isAssignedRetailer) {
      return 'retailer';
    }

    // Check regular user permissions
    const list = await List.findOne({
      _id: listId,
      $or: [
        { userId }, // Owner
        { 'sharedWith.userId': userId } // Shared user
      ]
    }).lean();

    if (!list) {
      return null;
    }

    // Check if user is owner
    if (list.userId.toString() === userId) {
      return 'owner';
    }

    // Check shared permissions
    const sharedUser = list.sharedWith?.find(
      (shared) => shared.userId.toString() === userId
    );

    if (sharedUser) {
      return sharedUser.permission as 'read' | 'write';
    }

    return null;
  } catch (error) {
    console.error('Error getting user list permission:', error);
    return null;
  }
}

/**
 * Validate that a user can perform a specific action on a list
 * Also handles retailer-specific actions
 * @param listId - The ID of the list
 * @param userId - The ID of the user
 * @param action - The action being performed
 * @returns Promise<boolean> - True if action is allowed, false otherwise
 */
export async function validateListAction(
  listId: string,
  userId: string,
  action: 'read' | 'write' | 'share' | 'delete' | 'retailer-update-item' | 'retailer-update-status'
): Promise<boolean> {
  const permission = await getUserListPermission(listId, userId);

  if (!permission) {
    return false;
  }

  switch (action) {
    case 'read':
      return ['owner', 'write', 'read', 'retailer'].includes(permission);
    case 'write':
      return ['owner', 'write'].includes(permission);
    case 'share':
    case 'delete':
      return permission === 'owner';
    case 'retailer-update-item':
    case 'retailer-update-status':
      // Only retailers assigned to the list can perform these actions
      return permission === 'retailer';
    default:
      return false;
  }
}

/**
 * Check if a retailer has permission to access a list
 * @param listId - The ID of the list to check
 * @param retailerId - The ID of the retailer
 * @returns Promise<boolean> - True if retailer has access, false otherwise
 */
export async function checkRetailerListPermission(
  listId: string,
  retailerId: string
): Promise<boolean> {
  return validateRetailerAccess(listId, retailerId);
}
