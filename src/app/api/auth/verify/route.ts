/**
 * @swagger
 * /api/auth/verify:
 *   get:
 *     summary: Verify JWT token
 *     description: Verifies a JWT token and returns the associated user information. This endpoint is not protected by middleware (it's used for token verification).
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Token is valid and user information retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized - Invalid or expired token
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
import { verifyToken, extractTokenFromHeader } from '@/lib/jwt';
import User from '@/models/User';
import type { IVerifyTokenResponse } from '@/types/auth.types';
import type { IUser } from '@/types/user.types';

export async function GET(request: NextRequest) {
  try {
    // Extract token from Authorization header
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' } as IVerifyTokenResponse,
        { status: 401 }
      );
    }

    // Verify JWT token
    const payload = verifyToken(token);

    if (!payload || !payload.userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' } as IVerifyTokenResponse,
        { status: 401 }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Fetch user from database
    const user = await User.findById(payload.userId);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' } as IVerifyTokenResponse,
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
        user: safeUser,
      } as IVerifyTokenResponse,
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in verify token route:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' } as IVerifyTokenResponse,
      { status: 500 }
    );
  }
}

