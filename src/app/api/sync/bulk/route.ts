/**
 * Bulk Sync API Route
 * Handles bulk synchronization of lists and items with conflict detection
 * 
 * POST /api/sync/bulk - Primary sync endpoint for offline-first mobile apps
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { generateSyncToken, generateId } from '@/lib/id-generator';
import { detectConflict } from '@/lib/conflict-detector';
import List from '@/models/List';
import type { IBulkSyncRequest, IBulkSyncResponse, IConflictResolution } from '@/types/list.types';

/**
 * POST /api/sync/bulk
 * Handle bulk synchronization of lists and items
 * 
 * This is the primary sync endpoint for offline-first mobile apps.
 * It processes all client changes and returns server changes with conflict detection.
 * 
 * Request Body:
 * - lists: { created: [], updated: [], deleted: [] }
 * - items: { created: [], updated: [], deleted: [] }
 * - lastSyncAt: ISO timestamp of last successful sync
 * 
 * Response:
 * - lists: { created: [], updated: [], conflicts: [] }
 * - items: { created: [], updated: [], conflicts: [] }
 * - serverTimestamp: Current server timestamp
 * - nextSyncToken: Token for next sync operation
 */
export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Parse request body
    const body: IBulkSyncRequest = await request.json();

    // Validate request body
    if (!body.lastSyncAt || typeof body.lastSyncAt !== 'string') {
      return NextResponse.json(
        { success: false, error: 'lastSyncAt is required' },
        { status: 400 }
      );
    }

    if (!body.lists || !body.items) {
      return NextResponse.json(
        { success: false, error: 'lists and items are required' },
        { status: 400 }
      );
    }

    // Validate lastSyncAt format
    const lastSyncDate = new Date(body.lastSyncAt);
    if (isNaN(lastSyncDate.getTime())) {
      return NextResponse.json(
        { success: false, error: 'Invalid lastSyncAt format' },
        { status: 400 }
      );
    }

    // Initialize response
    const response: IBulkSyncResponse = {
      lists: { created: [], updated: [], conflicts: [] },
      items: { created: [], updated: [], conflicts: [] },
      serverTimestamp: new Date().toISOString(),
      nextSyncToken: generateSyncToken()
    };

    // Process created lists
    for (const listData of body.lists.created) {
      try {
        // Ensure userId is set correctly
        const listToCreate = { ...listData, userId };
        
        // Remove _id if present to let MongoDB generate a new one
        if ('_id' in listToCreate) {
          delete (listToCreate as any)._id;
        }
        
        // Validate items before creating - ensure all items have valid IDs
        // This prevents database errors and provides better error messages
        if (listToCreate.items && Array.isArray(listToCreate.items)) {
          const itemsWithoutIds: number[] = [];
          const itemIds: string[] = [];
          
          for (let i = 0; i < listToCreate.items.length; i++) {
            const item = listToCreate.items[i];
            if (!item.id || item.id === null || item.id === undefined || item.id.trim() === '') {
              itemsWithoutIds.push(i);
            } else {
              itemIds.push(item.id);
            }
          }
          
          // Check for duplicate IDs
          const uniqueIds = new Set(itemIds);
          if (itemIds.length !== uniqueIds.size) {
            console.error('Error creating list: Duplicate item IDs found');
            continue; // Skip this list and continue with others
          }
          
          // If items are missing IDs, the pre-save middleware will generate them
          // But we log a warning for debugging
          if (itemsWithoutIds.length > 0) {
            console.warn(`List has ${itemsWithoutIds.length} items without IDs - will be auto-generated`);
          }
        }
        
        const createdList = await List.create(listToCreate);
        response.lists.created.push(createdList);
      } catch (error) {
        console.error('Error creating list:', error);
        // Continue with other operations even if one fails
      }
    }

    // Process updated lists with conflict detection
    for (const listData of body.lists.updated) {
      try {
        const existingList = await List.findOne({ 
          _id: listData._id, 
          userId 
        }).lean();

        if (!existingList) {
          // List doesn't exist or user doesn't own it, skip
          continue;
        }

        // Check for conflicts
        const conflict = detectConflict(existingList, listData, body.lastSyncAt);
        if (conflict) {
          response.lists.conflicts.push(conflict);
        } else {
          // No conflict, update the list
          const updatedList = await List.findOneAndUpdate(
            { _id: listData._id, userId },
            { ...listData, userId }, // Ensure userId is preserved
            { new: true, runValidators: true }
          ).lean();
          
          if (updatedList) {
            response.lists.updated.push(updatedList);
          }
        }
      } catch (error) {
        console.error('Error updating list:', error);
        // Continue with other operations
      }
    }

    // Process deleted lists (soft delete)
    for (const listId of body.lists.deleted) {
      try {
        await List.updateOne(
          { _id: listId, userId },
          { isArchived: true }
        );
      } catch (error) {
        console.error('Error deleting list:', error);
        // Continue with other operations
      }
    }

    // Process created items
    for (const itemData of body.items.created) {
      try {
        const { listId, item } = itemData;
        
        // Check if user has write permission for this list
        const list = await List.findOne({
          _id: listId,
          $or: [
            { userId },
            { 'sharedWith': { $elemMatch: { userId, permission: 'write' } } }
          ]
        });

        if (!list) {
          continue; // Skip if no permission
        }

        // Validate item has an ID before adding
        // If missing, generate one (though this shouldn't happen in normal flow)
        const itemToAdd = {
          ...item,
          id: item.id || generateId(), // Generate ID if missing
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        // Check for duplicate ID within the list before adding
        const existingItem = list.items.find(listItem => listItem.id === itemToAdd.id);
        if (existingItem) {
          console.error(`Item with ID ${itemToAdd.id} already exists in list ${listId}`);
          continue; // Skip this item and continue with others
        }

        // Add item to list
        list.items.push(itemToAdd);

        await list.save();
        response.items.created.push(itemData);
      } catch (error) {
        console.error('Error creating item:', error);
        // Continue with other operations
      }
    }

    // Process updated items with conflict detection
    for (const itemData of body.items.updated) {
      try {
        const { listId, item } = itemData;
        
        const list = await List.findOne({
          _id: listId,
          $or: [
            { userId },
            { 'sharedWith': { $elemMatch: { userId, permission: 'write' } } }
          ]
        });

        if (!list) {
          continue; // Skip if no permission
        }

        const existingItem = list.items.find(listItem => listItem.id === item.id);
        if (!existingItem) {
          continue; // Item doesn't exist
        }

        // Check for conflicts
        const conflict = detectConflict(existingItem, item, body.lastSyncAt);
        if (conflict) {
          // Modify conflict to include listId for items
          const itemConflict: IConflictResolution = {
            ...conflict,
            entityId: `${listId}:${item.id}` // Format: listId:itemId
          };
          response.items.conflicts.push(itemConflict);
        } else {
          // No conflict, update the item
          Object.assign(existingItem, item, { updatedAt: new Date() });
          await list.save();
          response.items.updated.push(itemData);
        }
      } catch (error) {
        console.error('Error updating item:', error);
        // Continue with other operations
      }
    }

    // Process deleted items
    for (const itemData of body.items.deleted) {
      try {
        const { listId, itemId } = itemData;
        
        const list = await List.findOne({
          _id: listId,
          $or: [
            { userId },
            { 'sharedWith': { $elemMatch: { userId, permission: 'write' } } }
          ]
        });

        if (!list) {
          continue; // Skip if no permission
        }

        // Remove item from list
        const itemIndex = list.items.findIndex(listItem => listItem.id === itemId);
        if (itemIndex !== -1) {
          list.items.splice(itemIndex, 1);
          await list.save();
        }
      } catch (error) {
        console.error('Error deleting item:', error);
        // Continue with other operations
      }
    }

    return NextResponse.json({ success: true, data: response });

  } catch (error) {
    console.error('Error in bulk sync:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process bulk sync' },
      { status: 500 }
    );
  }
}
