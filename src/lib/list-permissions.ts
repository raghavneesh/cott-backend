/**
 * List Permissions Utilities
 * Check and validate list access permissions for users
 */

import List from '@/models/List';

/**
 * Check if a user has the required permission for a list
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
 * @param listId - The ID of the list to check
 * @param userId - The ID of the user to check
 * @returns Promise<'owner' | 'write' | 'read' | null> - Permission level or null if no access
 */
export async function getUserListPermission(
  listId: string,
  userId: string
): Promise<'owner' | 'write' | 'read' | null> {
  try {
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
 * @param listId - The ID of the list
 * @param userId - The ID of the user
 * @param action - The action being performed
 * @returns Promise<boolean> - True if action is allowed, false otherwise
 */
export async function validateListAction(
  listId: string,
  userId: string,
  action: 'read' | 'write' | 'share' | 'delete'
): Promise<boolean> {
  const permission = await getUserListPermission(listId, userId);

  if (!permission) {
    return false;
  }

  switch (action) {
    case 'read':
      return ['owner', 'write', 'read'].includes(permission);
    case 'write':
      return ['owner', 'write'].includes(permission);
    case 'share':
    case 'delete':
      return permission === 'owner';
    default:
      return false;
  }
}
