/**
 * Incremental Sync API Route
 * Handles fetching changes since a specific timestamp
 * 
 * GET /api/sync/changes - Get incremental changes since last sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import List from '@/models/List';
import type { ISyncChangesResponse } from '@/types/list.types';

/**
 * GET /api/sync/changes
 * Get incremental changes since last sync
 * 
 * Query Parameters:
 * - since: ISO timestamp of last sync (required)
 * - token: Sync token from previous response (optional)
 * 
 * Response:
 * - changes: { lists: { created: [], updated: [], deleted: [] }, items: { created: [], updated: [], deleted: [] } }
 * - serverTimestamp: Current server timestamp
 * - hasMore: Whether there are more changes to fetch
 * - nextToken: Token for next batch (if hasMore is true)
 */
export async function GET(request: NextRequest) {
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

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const since = searchParams.get('since');

    // Validate required parameters
    if (!since) {
      return NextResponse.json(
        { success: false, error: 'since parameter is required' },
        { status: 400 }
      );
    }

    // Validate since timestamp format
    const sinceDate = new Date(since);
    if (isNaN(sinceDate.getTime())) {
      return NextResponse.json(
        { success: false, error: 'Invalid since timestamp format' },
        { status: 400 }
      );
    }

    // Fetch lists modified after 'since' timestamp
    const modifiedLists = await List.find({
      $or: [
        { userId }, // Lists owned by user
        { 'sharedWith.userId': userId } // Lists shared with user
      ],
      updatedAt: { $gt: sinceDate }
    }).lean();

    // Separate lists into created, updated, and deleted
    const createdLists = modifiedLists.filter(list => 
      new Date(list.createdAt) > sinceDate
    );

    const updatedLists = modifiedLists.filter(list => 
      !list.isArchived && new Date(list.createdAt) <= sinceDate
    );

    const deletedLists = modifiedLists.filter(list => 
      list.isArchived && new Date(list.createdAt) <= sinceDate
    ).map(list => list._id);

    // Extract items from lists
    const createdItems: Array<{ listId: string; item: any }> = [];
    const updatedItems: Array<{ listId: string; item: any }> = [];
    const deletedItems: Array<{ listId: string; itemId: string }> = [];

    for (const list of modifiedLists) {
      // Process items that were created after the since timestamp
      const createdListItems = list.items.filter(item => 
        new Date(item.createdAt) > sinceDate
      );
      for (const item of createdListItems) {
        createdItems.push({ listId: list._id, item });
      }

      // Process items that were updated after the since timestamp
      const updatedListItems = list.items.filter(item => 
        new Date(item.createdAt) <= sinceDate && 
        new Date(item.updatedAt) > sinceDate
      );
      for (const item of updatedListItems) {
        updatedItems.push({ listId: list._id, item });
      }

      // Note: We don't track deleted items in this simple implementation
      // In a more sophisticated system, you might maintain a separate
      // "deleted items" collection or add a "deletedAt" field to items
    }

    // Build response
    const response: ISyncChangesResponse = {
      changes: {
        lists: {
          created: createdLists,
          updated: updatedLists,
          deleted: deletedLists
        },
        items: {
          created: createdItems,
          updated: updatedItems,
          deleted: deletedItems // Empty in this implementation
        }
      },
      serverTimestamp: new Date().toISOString(),
      hasMore: false, // Simple implementation - no pagination
      nextToken: undefined
    };

    return NextResponse.json({ success: true, data: response });

  } catch (error) {
    console.error('Error fetching sync changes:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sync changes' },
      { status: 500 }
    );
  }
}
