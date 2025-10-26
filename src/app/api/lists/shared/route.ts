/**
 * Shared Lists API Route
 * Handles fetching lists shared with the current user
 * 
 * GET /api/lists/shared - Get lists shared with current user
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import List from '@/models/List';
import User from '@/models/User';

/**
 * GET /api/lists/shared
 * Get lists shared with the current user
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 50, max: 100)
 * - includeArchived: Include archived lists (default: false)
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
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')));
    const includeArchived = searchParams.get('includeArchived') === 'true';

    // Build query for lists shared with the user
    const query: any = {
      'sharedWith.userId': userId,
      userId: { $ne: userId } // Exclude lists owned by the user
    };

    // Add archived filter
    if (!includeArchived) {
      query.isArchived = false;
    }

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const sharedLists = await List.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const total = await List.countDocuments(query);

    // Calculate pagination info
    const hasMore = skip + sharedLists.length < total;

    // Enrich lists with owner information
    const enrichedLists = await Promise.all(
      sharedLists.map(async (list) => {
        const owner = await User.findById(list.userId).select('name email picture').lean();
        const userShareInfo = list.sharedWith?.find(
          share => share.userId.toString() === userId
        );

        return {
          ...list,
          owner: {
            _id: owner?._id,
            name: owner?.name,
            email: owner?.email,
            picture: owner?.picture
          },
          userPermission: userShareInfo?.permission || 'read'
        };
      })
    );

    const response = {
      lists: enrichedLists,
      total,
      page,
      limit,
      hasMore
    };

    return NextResponse.json({ success: true, data: response });

  } catch (error) {
    console.error('Error fetching shared lists:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch shared lists' },
      { status: 500 }
    );
  }
}
