/**
 * Reorder Items API Route
 * Handles PUT operation for reordering items within a list
 * 
 * PUT /api/lists/[id]/items/reorder - Reorder items in a list
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { validateListAction } from '@/lib/list-permissions';
import List from '@/models/List';
import type { IReorderItemsRequest } from '@/types/list.types';

/**
 * PUT /api/lists/[id]/items/reorder
 * Reorder items within a list
 * 
 * Request Body:
 * - itemIds: Array of item IDs in the desired order
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { id: listId } = params;

    // Validate list ID format
    if (!listId || typeof listId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    // Parse request body
    const body: IReorderItemsRequest = await request.json();

    // Validate request body
    if (!body.itemIds || !Array.isArray(body.itemIds)) {
      return NextResponse.json(
        { success: false, error: 'itemIds must be an array' },
        { status: 400 }
      );
    }

    if (body.itemIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'itemIds array cannot be empty' },
        { status: 400 }
      );
    }

    // Validate that all itemIds are strings
    for (const itemId of body.itemIds) {
      if (typeof itemId !== 'string') {
        return NextResponse.json(
          { success: false, error: 'All item IDs must be strings' },
          { status: 400 }
        );
      }
    }

    // Check if user has write permission for this list
    const hasPermission = await validateListAction(listId, userId, 'write');
    if (!hasPermission) {
      return NextResponse.json(
        { success: false, error: 'List not found or access denied' },
        { status: 404 }
      );
    }

    // Find the list
    const list = await List.findOne({
      _id: listId,
      $or: [
        { userId }, // Lists owned by user
        { 'sharedWith': { $elemMatch: { userId, permission: 'write' } } } // Lists shared with write permission
      ]
    });

    if (!list) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    // Validate that all provided item IDs exist in the list
    const existingItemIds = list.items.map(item => item.id);
    const invalidItemIds = body.itemIds.filter(itemId => !existingItemIds.includes(itemId));
    
    if (invalidItemIds.length > 0) {
      return NextResponse.json(
        { success: false, error: `Invalid item IDs: ${invalidItemIds.join(', ')}` },
        { status: 400 }
      );
    }

    // Check for duplicate item IDs in the request
    const uniqueItemIds = new Set(body.itemIds);
    if (uniqueItemIds.size !== body.itemIds.length) {
      return NextResponse.json(
        { success: false, error: 'Duplicate item IDs found in request' },
        { status: 400 }
      );
    }

    // Create a map of items for quick lookup
    const itemMap = new Map(list.items.map(item => [item.id, item]));

    // Reorder items based on the provided order
    const reorderedItems = [];
    for (let i = 0; i < body.itemIds.length; i++) {
      const itemId = body.itemIds[i];
      if (!itemId) continue; // Skip undefined items
      const item = itemMap.get(itemId);
      if (item) {
        item.order = i;
        reorderedItems.push(item);
      }
    }

    // Add any items that weren't in the reorder list (shouldn't happen with validation above)
    for (const item of list.items) {
      if (!body.itemIds.includes(item.id)) {
        item.order = reorderedItems.length;
        reorderedItems.push(item);
      }
    }

    // Update the list with reordered items
    list.items = reorderedItems;
    await list.save();

    return NextResponse.json({ 
      success: true, 
      data: { 
        message: 'Items reordered successfully',
        items: list.items.map(item => ({ id: item.id, order: item.order }))
      } 
    });

  } catch (error) {
    console.error('Error reordering items:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to reorder items' },
      { status: 500 }
    );
  }
}
