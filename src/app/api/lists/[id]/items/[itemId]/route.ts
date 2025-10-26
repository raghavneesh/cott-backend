/**
 * Individual List Item API Route
 * Handles PUT and DELETE operations for a specific list item
 * 
 * PUT /api/lists/[id]/items/[itemId] - Update a list item
 * DELETE /api/lists/[id]/items/[itemId] - Delete a list item
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { validateListAction } from '@/lib/list-permissions';
import List from '@/models/List';
import type { IUpdateListItemRequest } from '@/types/list.types';

/**
 * PUT /api/lists/[id]/items/[itemId]
 * Update a specific list item
 * 
 * Request Body:
 * - text: Item text
 * - completed: Completion status
 * - notes: Notes
 * - quantity: Quantity
 * - category: Category
 * - priority: Priority ('low', 'medium', 'high')
 * - order: Order position
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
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

    const { id: listId, itemId } = params;

    // Validate parameters
    if (!listId || typeof listId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    if (!itemId || typeof itemId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid item ID' },
        { status: 400 }
      );
    }

    // Parse request body
    const body: IUpdateListItemRequest = await request.json();

    // Validate optional fields
    if (body.text !== undefined) {
      if (typeof body.text !== 'string' || body.text.trim().length === 0) {
        return NextResponse.json(
          { success: false, error: 'Item text cannot be empty' },
          { status: 400 }
        );
      }
    }

    if (body.priority !== undefined && !['low', 'medium', 'high'].includes(body.priority)) {
      return NextResponse.json(
        { success: false, error: 'Priority must be low, medium, or high' },
        { status: 400 }
      );
    }

    if (body.quantity !== undefined && (typeof body.quantity !== 'number' || body.quantity < 0)) {
      return NextResponse.json(
        { success: false, error: 'Quantity must be a non-negative number' },
        { status: 400 }
      );
    }

    if (body.order !== undefined && (typeof body.order !== 'number' || body.order < 0)) {
      return NextResponse.json(
        { success: false, error: 'Order must be a non-negative number' },
        { status: 400 }
      );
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

    // Find the item
    const item = list.items.find(item => item.id === itemId);
    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      );
    }

    // Update item fields
    if (body.text !== undefined) item.text = body.text.trim();
    if (body.completed !== undefined) item.completed = body.completed;
    if (body.notes !== undefined) item.notes = body.notes?.trim();
    if (body.quantity !== undefined) item.quantity = body.quantity;
    if (body.category !== undefined) item.category = body.category?.trim();
    if (body.priority !== undefined) item.priority = body.priority;
    if (body.order !== undefined) item.order = body.order;

    // Update timestamp
    item.updatedAt = new Date();

    // Save the list
    await list.save();

    return NextResponse.json({ success: true, data: item });

  } catch (error) {
    console.error('Error updating list item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update list item' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lists/[id]/items/[itemId]
 * Delete a specific list item
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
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

    const { id: listId, itemId } = params;

    // Validate parameters
    if (!listId || typeof listId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid list ID' },
        { status: 400 }
      );
    }

    if (!itemId || typeof itemId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid item ID' },
        { status: 400 }
      );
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

    // Find and remove the item
    const itemIndex = list.items.findIndex(item => item.id === itemId);
    if (itemIndex === -1) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      );
    }

    // Remove the item
    list.items.splice(itemIndex, 1);

    // Save the list
    await list.save();

    return NextResponse.json({ 
      success: true, 
      data: { message: 'Item deleted successfully' } 
    });

  } catch (error) {
    console.error('Error deleting list item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete list item' },
      { status: 500 }
    );
  }
}
