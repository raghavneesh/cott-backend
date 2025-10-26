/**
 * Remove Sharing API Route
 * Handles removing sharing access for a specific user
 * 
 * DELETE /api/lists/[id]/share/[userId] - Remove user from sharedWith array
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { validateListAction } from '@/lib/list-permissions';
import List from '@/models/List';

/**
 * DELETE /api/lists/[id]/share/[userId]
 * Remove sharing access for a specific user
 * Only the list owner can remove sharing
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; userId: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const currentUserId = getAuthenticatedUserId(request);
    if (!currentUserId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id: listId, userId: targetUserId } = params;

    // Validate parameters
    if (!listId || typeof listId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    if (!targetUserId || typeof targetUserId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID' },
        { status: 400 }
      );
    }

    // Check if current user is the owner of this list (only owners can remove sharing)
    const hasPermission = await validateListAction(listId, currentUserId, 'share');
    if (!hasPermission) {
      return NextResponse.json(
        { success: false, error: 'List not found or access denied' },
        { status: 404 }
      );
    }

    // Find the list
    const list = await List.findOne({ _id: listId, userId: currentUserId });
    if (!list) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    // Check if the target user is actually shared with this list
    const shareIndex = list.sharedWith?.findIndex(
      share => share.userId.toString() === targetUserId
    );

    if (shareIndex === -1 || shareIndex === undefined) {
      return NextResponse.json(
        { success: false, error: 'User is not shared with this list' },
        { status: 404 }
      );
    }

    // Remove the user from sharedWith array
    list.sharedWith = list.sharedWith || [];
    list.sharedWith.splice(shareIndex, 1);
    await list.save();

    return NextResponse.json({ 
      success: true, 
      data: { 
        message: 'Sharing access removed successfully' 
      } 
    });

  } catch (error) {
    console.error('Error removing sharing:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to remove sharing' },
      { status: 500 }
    );
  }
}
