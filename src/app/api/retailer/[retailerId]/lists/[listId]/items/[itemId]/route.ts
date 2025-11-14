/**
 * Retailer Item Update API Route
 * Handles updating item details that retailers can modify
 * 
 * PUT /api/retailer/[retailerId]/lists/[listId]/items/[itemId]
 * Request Body: { notes?: string, quantity?: number, markCompletedByRetailer?: boolean }
 * Returns: { success: true, data: IList } or error
 * 
 * Retailers can only update:
 * - notes
 * - quantity
 * - markCompletedByRetailer flag
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { getRetailerUserId, validateRetailerAccess } from '@/lib/retailer-helpers';
import List from '@/models/List';
import type { IRetailerUpdateItemRequest } from '@/types/list.types';

export async function PUT(
  request: NextRequest,
  { params }: { params: { retailerId: string; listId: string; itemId: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const authenticatedUserId = getAuthenticatedUserId(request);
    if (!authenticatedUserId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { retailerId, listId, itemId } = params;

    // Get actual retailer user ID from slug or ID
    const actualRetailerId = await getRetailerUserId(retailerId);
    if (!actualRetailerId) {
      return NextResponse.json(
        { success: false, error: 'Retailer not found' },
        { status: 404 }
      );
    }

    // Verify authenticated user is the retailer
    if (authenticatedUserId !== actualRetailerId) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Validate retailer has access to this list
    const hasAccess = await validateRetailerAccess(listId, actualRetailerId);
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, error: 'List not found or not assigned to this retailer' },
        { status: 404 }
      );
    }

    // Parse request body
    const body: IRetailerUpdateItemRequest = await request.json();

    // Validate that only allowed fields are being updated
    const allowedFields = ['notes', 'quantity', 'markCompletedByRetailer'];
    const providedFields = Object.keys(body);
    const invalidFields = providedFields.filter(field => !allowedFields.includes(field));

    if (invalidFields.length > 0) {
      return NextResponse.json(
        { success: false, error: `Retailers can only update: ${allowedFields.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate quantity if provided
    if (body.quantity !== undefined) {
      if (typeof body.quantity !== 'number' || body.quantity < 0) {
        return NextResponse.json(
          { success: false, error: 'Quantity must be a non-negative number' },
          { status: 400 }
        );
      }
    }

    // Validate notes length if provided
    if (body.notes !== undefined && body.notes.length > 1000) {
      return NextResponse.json(
        { success: false, error: 'Notes cannot exceed 1000 characters' },
        { status: 400 }
      );
    }

    // Fetch the list
    const list = await List.findOne({
      _id: listId,
      assignedRetailerId: actualRetailerId,
    });

    if (!list) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    // Find the item
    const item = list.items.find((item) => item.id === itemId);
    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      );
    }

    // Update allowed fields
    if (body.notes !== undefined) {
      item.notes = body.notes.trim() || undefined;
    }
    if (body.quantity !== undefined) {
      item.quantity = body.quantity;
    }
    if (body.markCompletedByRetailer !== undefined) {
      item.markCompletedByRetailer = body.markCompletedByRetailer;
      // If retailer marks as completed, also set the completed flag
      if (body.markCompletedByRetailer) {
        item.completed = true;
      }
    }

    // Update item's updatedAt timestamp
    item.updatedAt = new Date();

    // Check if all items are now checked by retailer
    // If so, automatically update list status to "Picking"
    const allItemsChecked = list.items.length > 0 && 
      list.items.every(item => item.markCompletedByRetailer === true);
    
    if (allItemsChecked && list.retailerStatus !== 'Picking' && list.retailerStatus !== 'Ready' && list.retailerStatus !== 'Completed') {
      // Only auto-update to Picking if status is not already Picking, Ready, or Completed
      // This prevents overriding manual status changes
      list.retailerStatus = 'Picking';
    }

    // Save the list
    await list.save();

    return NextResponse.json({ success: true, data: list });

  } catch (error) {
    console.error('Error updating retailer item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update item' },
      { status: 500 }
    );
  }
}

