/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     description: Returns the current authenticated user's information. This endpoint is protected by middleware which verifies the JWT token.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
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
      attachedRetailers: user.attachedRetailers?.map((ar) => ({
        retailerId: ar.retailerId.toString(),
        attachedAt: ar.attachedAt,
        lastUsed: ar.lastUsed,
      })) || [],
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

