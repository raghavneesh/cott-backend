/**
 * Retailer List Operations API Route
 * Handles fetching and basic operations on a specific list assigned to a retailer
 * 
 * GET /api/retailer/[retailerId]/lists/[listId] - Get specific list
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { getRetailerUserId, validateRetailerAccess } from '@/lib/retailer-helpers';
import List from '@/models/List';

export async function GET(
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

    // Fetch the list
    const list = await List.findOne({
      _id: listId,
      assignedRetailerId: actualRetailerId,
    }).lean();

    if (!list) {
      return NextResponse.json(
        { success: false, error: 'List not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: list });

  } catch (error) {
    console.error('Error fetching retailer list:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch list' },
      { status: 500 }
    );
  }
}

