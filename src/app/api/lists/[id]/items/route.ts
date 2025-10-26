/**
 * List Items API Route
 * Handles POST operation for creating new list items
 * 
 * POST /api/lists/[id]/items - Add a new item to a list
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { validateListAction } from '@/lib/list-permissions';
import { generateId } from '@/lib/id-generator';
import List from '@/models/List';
import type { ICreateListItemRequest } from '@/types/list.types';

/**
 * POST /api/lists/[id]/items
 * Add a new item to a list
 * 
 * Request Body:
 * - text: Item text (required)
 * - notes: Optional notes
 * - quantity: Optional quantity
 * - category: Optional category
 * - priority: Optional priority ('low', 'medium', 'high')
 * - order: Optional order position (defaults to end of list)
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
    const body: ICreateListItemRequest = await request.json();

    // Validate required fields
    if (!body.text || typeof body.text !== 'string' || body.text.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Item text is required' },
        { status: 400 }
      );
    }

    // Validate optional fields
    if (body.priority && !['low', 'medium', 'high'].includes(body.priority)) {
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

    // Create new item
    const newItem = {
      id: generateId(),
      text: body.text.trim(),
      completed: false,
      order: body.order ?? list.items.length,
      notes: body.notes?.trim(),
      quantity: body.quantity,
      category: body.category?.trim(),
      priority: body.priority,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Add item to list
    list.items.push(newItem);
    await list.save();

    return NextResponse.json(
      { success: true, data: newItem },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating list item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create list item' },
      { status: 500 }
    );
  }
}
