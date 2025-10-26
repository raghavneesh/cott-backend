/**
 * Share List API Route
 * Handles sharing lists with other users
 * 
 * POST /api/lists/[id]/share - Share a list with another user
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { validateListAction } from '@/lib/list-permissions';
import List from '@/models/List';
import User from '@/models/User';
import type { IShareListRequest } from '@/types/list.types';

/**
 * POST /api/lists/[id]/share
 * Share a list with another user by email
 * 
 * Request Body:
 * - userEmail: Email of the user to share with
 * - permission: 'read' or 'write' permission level
 */
export async function POST(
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
    const body: IShareListRequest = await request.json();

    // Validate required fields
    if (!body.userEmail || typeof body.userEmail !== 'string') {
      return NextResponse.json(
        { success: false, error: 'userEmail is required' },
        { status: 400 }
      );
    }

    if (!body.permission || !['read', 'write'].includes(body.permission)) {
      return NextResponse.json(
        { success: false, error: 'permission must be read or write' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.userEmail)) {
      return NextResponse.json(
        { success: false, error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Check if user is the owner of this list (only owners can share)
    const hasPermission = await validateListAction(listId, userId, 'share');
    if (!hasPermission) {
      return NextResponse.json(
        { success: false, error: 'List not found or access denied' },
        { status: 404 }
      );
    }

    // Find the target user by email
    const targetUser = await User.findOne({ 
      email: body.userEmail.toLowerCase().trim() 
    }).lean();

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user is trying to share with themselves
    if (targetUser._id.toString() === userId) {
      return NextResponse.json(
        { success: false, error: 'Cannot share list with yourself' },
        { status: 400 }
      );
    }

    // Find the list
    const list = await List.findOne({ _id: listId, userId });
    if (!list) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    // Check if user is already shared with this list
    const existingShare = list.sharedWith?.find(
      share => share.userId.toString() === targetUser._id.toString()
    );

    if (existingShare) {
      // Update existing share permission
      existingShare.permission = body.permission;
      existingShare.sharedAt = new Date();
    } else {
      // Add new share
      list.sharedWith = list.sharedWith || [];
      list.sharedWith.push({
        userId: targetUser._id.toString(),
        permission: body.permission,
        sharedAt: new Date()
      });
    }

    await list.save();

    return NextResponse.json({ 
      success: true, 
      data: { 
        message: `List shared with ${body.userEmail}`,
        sharedWith: {
          userId: targetUser._id,
          email: targetUser.email,
          name: targetUser.name,
          permission: body.permission
        }
      } 
    });

  } catch (error) {
    console.error('Error sharing list:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to share list' },
      { status: 500 }
    );
  }
}
