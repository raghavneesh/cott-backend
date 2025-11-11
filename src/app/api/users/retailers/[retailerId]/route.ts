/**
 * @swagger
 * /api/users/retailers/{retailerId}:
 *   delete:
 *     summary: Detach a retailer from the authenticated user's account
 *     description: Allows regular users to remove a retailer from their attached retailers list. Only regular users can detach retailers.
 *     tags: [Users, Retailers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: retailerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Retailer user ID to detach
 *     responses:
 *       200:
 *         description: Retailer detached successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Retailer detached successfully"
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
 *         description: Only regular users can detach retailers
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Retailer not found in attached list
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

/**
 * DELETE /api/users/retailers/[retailerId]
 * Detach a retailer from the authenticated user's account
 * 
 * Path Parameters:
 * - retailerId: string (required) - The retailer user ID to detach
 * 
 * Returns:
 * - Success confirmation message
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { retailerId: string } }
) {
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

    const { retailerId } = params;

    // Validate retailer ID format
    if (!retailerId || typeof retailerId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid retailer ID' } as IApiResponse,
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
        { success: false, error: 'Only regular users can detach retailers' } as IApiResponse,
        { status: 403 }
      );
    }

    // Check if retailer is in attached list
    const attachedRetailers = user.attachedRetailers || [];
    const retailerIndex = attachedRetailers.findIndex(
      (ar) => ar.retailerId.toString() === retailerId
    );

    if (retailerIndex === -1) {
      return NextResponse.json(
        { success: false, error: 'Retailer is not attached to your account' } as IApiResponse,
        { status: 404 }
      );
    }

    // Remove retailer from attached list
    attachedRetailers.splice(retailerIndex, 1);
    user.attachedRetailers = attachedRetailers;
    await user.save();

    return NextResponse.json(
      {
        success: true,
        data: { message: 'Retailer detached successfully' },
      } as IApiResponse<{ message: string }>,
      { status: 200 }
    );
  } catch (error) {
    console.error('Error detaching retailer from user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to detach retailer from user account' } as IApiResponse,
      { status: 500 }
    );
  }
}

