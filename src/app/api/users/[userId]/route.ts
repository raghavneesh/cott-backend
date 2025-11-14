/**
 * User API Route
 * Handles fetching user information by user ID
 * 
 * GET /api/users/[userId]
 * Returns: { success: true, user: IUser } or error
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import User from '@/models/User';
import type { IUser } from '@/types/user.types';

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware (optional - for public user info)
    const authenticatedUserId = getAuthenticatedUserId(request);

    const { userId } = params;

    // Validate user ID format
    if (!userId || typeof userId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID' },
        { status: 400 }
      );
    }

    // Fetch user from database
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Prepare safe user object to return (only public info)
    // For authenticated requests, return more info if needed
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
    return NextResponse.json({ success: true, user: safeUser });

  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

