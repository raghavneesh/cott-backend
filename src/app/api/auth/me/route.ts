/**
 * Current User API Route
 * Returns current authenticated user's information
 * 
 * GET /api/auth/me
 * Header: Authorization: Bearer <token>
 * Returns: { success: true, data: IUser } or error
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { verifyToken, extractTokenFromHeader } from '@/lib/jwt';
import User from '@/models/User';
import type { IApiResponse } from '@/types/api.types';
import type { IUser } from '@/types/user.types';

export async function GET(request: NextRequest) {
  try {
    // Extract token from Authorization header
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' } as IApiResponse,
        { status: 401 }
      );
    }

    // Verify JWT token
    const payload = verifyToken(token);

    if (!payload || !payload.userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' } as IApiResponse,
        { status: 401 }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Fetch user from database
    const user = await User.findById(payload.userId);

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

