/**
 * Retailer List Status Update API Route
 * Handles updating the retailer status of a list
 * 
 * PUT /api/retailer/[retailerId]/lists/[listId]/status
 * Request Body: { status: 'Received' | 'Picking' | 'Ready' | 'Completed' }
 * Returns: { success: true, data: IList } or error
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { getRetailerUserId, validateRetailerAccess } from '@/lib/retailer-helpers';
import List from '@/models/List';
import type { IUpdateRetailerStatusRequest } from '@/types/list.types';

export async function PUT(
  request: NextRequest,
  { params }: { params: { retailerId: string; listId: string } }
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

    const { retailerId, listId } = params;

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
    const body: IUpdateRetailerStatusRequest = await request.json();

    // Validate status
    const validStatuses = ['Received', 'Picking', 'Ready', 'Completed'];
    if (!body.status || !validStatuses.includes(body.status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status. Must be one of: Received, Picking, Ready, Completed' },
        { status: 400 }
      );
    }

    // Validate bill amount if provided
    if (body.billAmount !== undefined) {
      if (typeof body.billAmount !== 'number' || body.billAmount < 0) {
        return NextResponse.json(
          { success: false, error: 'Bill amount must be a non-negative number' },
          { status: 400 }
        );
      }
    }

    // Prepare update object
    const updateData: any = { retailerStatus: body.status };
    
    // Only update billAmount if status is Completed and amount is provided
    // If status is not Completed, clear billAmount
    if (body.status === 'Completed' && body.billAmount !== undefined) {
      updateData.billAmount = body.billAmount;
    } else if (body.status !== 'Completed') {
      // Clear bill amount if status is changed from Completed to something else
      updateData.billAmount = null;
    }

    // Update the list status and optionally bill amount
    const updatedList = await List.findOneAndUpdate(
      { _id: listId, assignedRetailerId: actualRetailerId },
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
    console.error('Error updating retailer status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update status' },
      { status: 500 }
    );
  }
}

