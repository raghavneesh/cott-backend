/**
 * Conflict Resolution API Route
 * Handles resolving sync conflicts between client and server data
 * 
 * POST /api/sync/resolve-conflict - Resolve sync conflicts
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { resolveConflict } from '@/lib/conflict-detector';
import List from '@/models/List';
import type { IConflictResolutionRequest } from '@/types/list.types';

/**
 * POST /api/sync/resolve-conflict
 * Resolve sync conflicts using specified resolution strategy
 * 
 * Request Body:
 * - entityType: 'list' or 'listItem'
 * - entityId: ID of the conflicted entity
 * - resolution: 'client', 'server', or 'merge'
 * - clientData: Client version (required for 'client' resolution)
 * - mergeData: Merged version (required for 'merge' resolution)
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
    const body: IConflictResolutionRequest = await request.json();

    // Validate required fields
    if (!body.entityType || !['list', 'listItem'].includes(body.entityType)) {
      return NextResponse.json(
        { success: false, error: 'entityType must be list or listItem' },
        { status: 400 }
      );
    }

    if (!body.entityId || typeof body.entityId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'entityId is required' },
        { status: 400 }
      );
    }

    if (!body.resolution || !['client', 'server', 'merge'].includes(body.resolution)) {
      return NextResponse.json(
        { success: false, error: 'resolution must be client, server, or merge' },
        { status: 400 }
      );
    }

    // Validate resolution-specific data
    if (body.resolution === 'client' && !body.clientData) {
      return NextResponse.json(
        { success: false, error: 'clientData is required for client resolution' },
        { status: 400 }
      );
    }

    if (body.resolution === 'merge' && !body.mergeData) {
      return NextResponse.json(
        { success: false, error: 'mergeData is required for merge resolution' },
        { status: 400 }
      );
    }

    let resolvedEntity;

    if (body.entityType === 'list') {
      // Handle list conflict resolution
      const listId = body.entityId;

      // Check if user has write permission for this list
      const list = await List.findOne({
        _id: listId,
        $or: [
          { userId },
          { 'sharedWith': { $elemMatch: { userId, permission: 'write' } } }
        ]
      });

      if (!list) {
        return NextResponse.json(
          { success: false, error: 'List not found or access denied' },
          { status: 404 }
        );
      }

      // Create a mock conflict object for resolution
      const mockConflict = {
        entityType: 'list' as const,
        entityId: listId,
        clientVersion: body.clientData,
        serverVersion: list.toObject(),
        conflictReason: 'Manual conflict resolution'
      };

      // Resolve the conflict
      resolvedEntity = resolveConflict(mockConflict, body.resolution);

      // Update the list with resolved data
      const updatedList = await List.findOneAndUpdate(
        { _id: listId },
        { ...resolvedEntity, userId }, // Ensure userId is preserved
        { new: true, runValidators: true }
      ).lean();

      if (!updatedList) {
        return NextResponse.json(
          { success: false, error: 'Failed to update list' },
          { status: 500 }
        );
      }

      return NextResponse.json({ 
        success: true, 
        data: { 
          message: 'Conflict resolved successfully',
          entity: updatedList
        } 
      });

    } else {
      // Handle list item conflict resolution
      // Parse entityId format: "listId:itemId"
      const [listId, itemId] = body.entityId.split(':');
      
      if (!listId || !itemId) {
        return NextResponse.json(
          { success: false, error: 'Invalid item entityId format' },
          { status: 400 }
        );
      }

      // Check if user has write permission for this list
      const list = await List.findOne({
        _id: listId,
        $or: [
          { userId },
          { 'sharedWith': { $elemMatch: { userId, permission: 'write' } } }
        ]
      });

      if (!list) {
        return NextResponse.json(
          { success: false, error: 'List not found or access denied' },
          { status: 404 }
        );
      }

      // Find the item
      const item = list.items.find(listItem => listItem.id === itemId);
      if (!item) {
        return NextResponse.json(
          { success: false, error: 'Item not found' },
          { status: 404 }
        );
      }

      // Create a mock conflict object for resolution
      const mockConflict = {
        entityType: 'listItem' as const,
        entityId: itemId,
        clientVersion: body.clientData,
        serverVersion: item,
        conflictReason: 'Manual conflict resolution'
      };

      // Resolve the conflict
      resolvedEntity = resolveConflict(mockConflict, body.resolution);

      // Update the item in the list
      Object.assign(item, resolvedEntity, { updatedAt: new Date() });

      // Save the list
      await list.save();

      return NextResponse.json({ 
        success: true, 
        data: { 
          message: 'Conflict resolved successfully',
          entity: item
        } 
      });
    }

  } catch (error) {
    console.error('Error resolving conflict:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to resolve conflict' },
      { status: 500 }
    );
  }
}
