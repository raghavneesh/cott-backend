/**
 * Current User API Route
 * Returns current authenticated user's information
 * 
 * GET /api/auth/me
 * Header: Authorization: Bearer <token>
 * Returns: { success: true, data: IUser } or error
 * 
 * Note: This route is protected by middleware.
 * Middleware verifies the JWT and sets x-user-id header.
 * This route just reads the user ID from the header.
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import User from '@/models/User';
import type { IApiResponse } from '@/types/api.types';
import type { IUser } from '@/types/user.types';

export async function GET(request: NextRequest) {
  try {
    // Get user ID from middleware (which already verified the JWT)
    const userId = getAuthenticatedUserId(request);

    // This should never happen if middleware is working correctly
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' } as IApiResponse,
        { status: 401 }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Fetch user from database using ID from middleware
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' } as IApiResponse,
        { status: 404 }
      );
    }

    // Prepare safe user object to return
    const safeUser: IUser = {
      _id: user._id.toString(),
      email: user.email,
      name: user.name,
      picture: user.picture,
      userType: user.userType,
      retailerProfileId: user.retailerProfileId?.toString(),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    // Return success response
    return NextResponse.json(
      {
        success: true,
        data: safeUser,
      } as IApiResponse<IUser>,
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in me route:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' } as IApiResponse,
      { status: 500 }
    );
  }
}

