/**
 * Individual List API Route
 * Handles GET, PUT, and DELETE operations for a specific list
 * 
 * GET /api/lists/[id] - Fetch a specific list
 * PUT /api/lists/[id] - Update list metadata
 * DELETE /api/lists/[id] - Soft delete list (set isArchived = true)
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { validateListAction } from '@/lib/list-permissions';
import List from '@/models/List';
import type { IUpdateListRequest } from '@/types/list.types';

/**
 * GET /api/lists/[id]
 * Fetch a specific list by ID
 */
export async function GET(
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

    const { id } = params;

    // Validate list ID format
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    // Check if user has read permission for this list
    const hasPermission = await validateListAction(id, userId, 'read');
    if (!hasPermission) {
      return NextResponse.json(
        { success: false, error: 'List not found or access denied' },
        { status: 404 }
      );
    }

    // Fetch the list
    const list = await List.findOne({
      _id: id,
      $or: [
        { userId }, // Lists owned by user
        { 'sharedWith.userId': userId } // Lists shared with user
      ]
    }).lean();

    if (!list) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: list });

  } catch (error) {
    console.error('Error fetching list:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch list' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/lists/[id]
 * Update list metadata (name, color, icon, isArchived)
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

    const { id } = params;

    // Validate list ID format
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    // Parse request body
    const body: IUpdateListRequest = await request.json();

    // Check if user has write permission for this list
    const hasPermission = await validateListAction(id, userId, 'write');
    if (!hasPermission) {
      return NextResponse.json(
        { success: false, error: 'List not found or access denied' },
        { status: 404 }
      );
    }

    // Validate update fields
    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim().length === 0) {
        return NextResponse.json(
          { success: false, error: 'List name cannot be empty' },
          { status: 400 }
        );
      }
    }

    if (body.color !== undefined && body.color !== null) {
      if (body.color && !/^#[0-9A-Fa-f]{6}$/.test(body.color)) {
        return NextResponse.json(
          { success: false, error: 'Color must be a valid hex color code' },
          { status: 400 }
        );
      }
    }

    // Build update object
    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.color !== undefined) updateData.color = body.color;
    if (body.icon !== undefined) updateData.icon = body.icon;
    if (body.isArchived !== undefined) updateData.isArchived = body.isArchived;

    // Update the list
    const updatedList = await List.findOneAndUpdate(
      { _id: id },
      updateData,
      { new: true, runValidators: true }
    ).lean();

    if (!updatedList) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updatedList });

  } catch (error) {
    console.error('Error updating list:', error);
    
    // Handle duplicate name error
    if (error instanceof Error && error.message.includes('duplicate')) {
      return NextResponse.json(
        { success: false, error: 'A list with this name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to update list' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lists/[id]
 * Soft delete a list (set isArchived = true)
 * Only the list owner can delete the list
 */
export async function DELETE(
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

    const { id } = params;

    // Validate list ID format
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    // Check if user is the owner of this list (only owners can delete)
    const hasPermission = await validateListAction(id, userId, 'delete');
    if (!hasPermission) {
      return NextResponse.json(
        { success: false, error: 'List not found or access denied' },
        { status: 404 }
      );
    }

    // Soft delete the list (set isArchived = true)
    const deletedList = await List.findOneAndUpdate(
      { _id: id, userId }, // Only owner can delete
      { isArchived: true },
      { new: true }
    ).lean();

    if (!deletedList) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: { message: 'List deleted successfully' } });

  } catch (error) {
    console.error('Error deleting list:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete list' },
      { status: 500 }
    );
  }
}
