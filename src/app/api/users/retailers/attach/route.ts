/**
 * @swagger
 * /api/users/retailers/attach:
 *   post:
 *     summary: Attach a retailer to the authenticated user's account
 *     description: Allows regular users to attach a retailer to their account. Only regular users can attach retailers. Lists can only be assigned to attached retailers.
 *     tags: [Users, Retailers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - retailerId
 *             properties:
 *               retailerId:
 *                 type: string
 *                 description: Retailer user ID to attach
 *                 example: "507f1f77bcf86cd799439014"
 *     responses:
 *       200:
 *         description: Retailer attached successfully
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
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Only regular users can attach retailers
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Retailer not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Retailer is already attached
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
import { isRetailer } from '@/lib/retailer-helpers';
import User from '@/models/User';
import type { IApiResponse } from '@/types/api.types';
import type { IUser } from '@/types/user.types';

/**
 * POST /api/users/retailers/attach
 * Attach a retailer to the authenticated user's account
 * 
 * Request Body:
 * - retailerId: string (required) - The retailer user ID to attach
 * 
 * Returns:
 * - Updated user object with attached retailers
 */
export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = await request.json();
    const { retailerId } = body;

    // Validate retailer ID
    if (!retailerId || typeof retailerId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Retailer ID is required' } as IApiResponse,
        { status: 400 }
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
        { success: false, error: 'Only regular users can attach retailers' } as IApiResponse,
        { status: 403 }
      );
    }

    // Verify the retailer exists and is actually a retailer
    const retailerExists = await isRetailer(retailerId);
    if (!retailerExists) {
      return NextResponse.json(
        { success: false, error: 'Retailer not found' } as IApiResponse,
        { status: 404 }
      );
    }

    // Check if retailer is already attached
    const attachedRetailers = user.attachedRetailers || [];
    if (attachedRetailers.some((ar) => ar.retailerId.toString() === retailerId)) {
      return NextResponse.json(
        { success: false, error: 'Retailer is already attached to your account' } as IApiResponse,
        { status: 409 }
      );
    }

    // Add retailer to attached list with metadata
    // Create new attached retailer object with retailerId, attachedAt, and lastUsed
    const now = new Date();
    attachedRetailers.push({
      retailerId: retailerId as any,
      attachedAt: now,
      lastUsed: now,
    });
    user.attachedRetailers = attachedRetailers;
    await user.save();

    // Fetch updated user with populated attached retailers
    const updatedUser = await User.findById(userId)
      .populate({
        path: 'attachedRetailers.retailerId',
        select: '_id email name picture userType retailerProfileId createdAt updatedAt',
      })
      .lean();

    // Prepare safe user object to return
    const safeUser: IUser = {
      _id: updatedUser!._id.toString(),
      email: updatedUser!.email,
      name: updatedUser!.name,
      picture: updatedUser!.picture,
      userType: updatedUser!.userType,
      retailerProfileId: updatedUser!.retailerProfileId?.toString(),
      attachedRetailers: (updatedUser!.attachedRetailers as any[])?.map((ar: any) => ({
        retailerId: typeof ar.retailerId === 'object' ? ar.retailerId._id.toString() : ar.retailerId.toString(),
        attachedAt: ar.attachedAt,
        lastUsed: ar.lastUsed,
      })),
      createdAt: updatedUser!.createdAt,
      updatedAt: updatedUser!.updatedAt,
    };

    return NextResponse.json(
      {
        success: true,
        data: safeUser,
      } as IApiResponse<IUser>,
      { status: 200 }
    );
  } catch (error) {
    console.error('Error attaching retailer to user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to attach retailer to user account' } as IApiResponse,
      { status: 500 }
    );
  }
}

