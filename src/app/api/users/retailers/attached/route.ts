/**
 * @swagger
 * /api/users/retailers/attached:
 *   get:
 *     summary: Get all retailers attached to the authenticated user's account
 *     description: Returns a list of all retailers that the authenticated user has attached, including their profile information. Only accessible to regular users.
 *     tags: [Users, Retailers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Attached retailers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user:
 *                         $ref: '#/components/schemas/User'
 *                       profile:
 *                         $ref: '#/components/schemas/RetailerProfile'
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Only regular users can view attached retailers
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
import { getAttachedRetailers } from '@/lib/retailer-helpers';
import User from '@/models/User';
import type { IApiResponse } from '@/types/api.types';
import type { IUser, IRetailerProfile } from '@/types/user.types';

/**
 * GET /api/users/retailers/attached
 * Fetch all retailers attached to the authenticated user's account
 * 
 * Returns:
 * - Array of retailer users with their profiles
 */
export async function GET(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' } as IApiResponse,
        { status: 401 }
      );
    }

    // Get the authenticated user
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' } as IApiResponse,
        { status: 404 }
      );
    }

    // Validate user is a regular user (not a retailer)
    if (user.userType !== 'regular') {
      return NextResponse.json(
        { success: false, error: 'Only regular users can view attached retailers' } as IApiResponse,
        { status: 403 }
      );
    }

    // Get attached retailers with their profiles and metadata
    // Already sorted by lastUsed (most recently used first) in helper function
    const attachedRetailers = await getAttachedRetailers(userId);

    // Format response data with metadata
    const formattedRetailers = attachedRetailers.map((item) => ({
      user: item.user as IUser,
      profile: item.profile as IRetailerProfile | null,
      metadata: {
        attachedAt: item.metadata.attachedAt,
        lastUsed: item.metadata.lastUsed,
      },
    }));

    return NextResponse.json(
      {
        success: true,
        data: formattedRetailers,
      } as IApiResponse<Array<{ user: IUser; profile: IRetailerProfile | null; metadata: { attachedAt: Date; lastUsed: Date } }>>,
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching attached retailers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch attached retailers' } as IApiResponse,
      { status: 500 }
    );
  }
}

