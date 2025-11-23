/**
 * @swagger
 * /api/admin/retailers/{retailerId}/activate:
 *   put:
 *     summary: Toggle retailer active status (Admin only)
 *     description: Activate or deactivate a retailer. When deactivating, sets inactivatedAt and inactivatedBy. When activating, clears these fields.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: retailerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Retailer user ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isActive
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 description: New active status
 *                 example: true
 *     responses:
 *       200:
 *         description: Active status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/RetailerProfile'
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
 *         description: Admin access required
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
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth-helpers';
import User from '@/models/User';
import RetailerProfile from '@/models/RetailerProfile';
import type { IApiResponse } from '@/types/api.types';
import type { IRetailerProfile } from '@/types/user.types';

export async function PUT(
  request: NextRequest,
  { params }: { params: { retailerId: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    // Verify admin access
    let adminId: string;
    try {
      adminId = requireAdmin(request);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('not authenticated')
      ) {
        return NextResponse.json(
          {
            success: false,
            error: 'Authentication required',
          } as IApiResponse,
          { status: 401 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          error: 'Admin access required',
        } as IApiResponse,
        { status: 403 }
      );
    }

    const { retailerId } = params;

    // Validate retailer ID
    if (!retailerId || typeof retailerId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid retailer ID' } as IApiResponse,
        { status: 400 }
      );
    }

    // Verify retailer exists
    const retailer = await User.findOne({
      _id: retailerId,
      userType: 'retailer',
    });

    if (!retailer) {
      return NextResponse.json(
        { success: false, error: 'Retailer not found' } as IApiResponse,
        { status: 404 }
      );
    }

    // Get retailer profile
    if (!retailer.retailerProfileId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Retailer profile not found',
        } as IApiResponse,
        { status: 404 }
      );
    }

    const retailerProfile = await RetailerProfile.findById(
      retailer.retailerProfileId
    );

    if (!retailerProfile) {
      return NextResponse.json(
        {
          success: false,
          error: 'Retailer profile not found',
        } as IApiResponse,
        { status: 404 }
      );
    }

    // Parse request body
    const body = await request.json();

    // Validate isActive field
    if (typeof body.isActive !== 'boolean') {
      return NextResponse.json(
        {
          success: false,
          error: 'isActive must be a boolean',
        } as IApiResponse,
        { status: 400 }
      );
    }

    // Update active status
    retailerProfile.isActive = body.isActive;

    if (!body.isActive) {
      // Deactivating: set inactivatedAt and inactivatedBy
      retailerProfile.inactivatedAt = new Date();
      retailerProfile.inactivatedBy = adminId;
    } else {
      // Activating: clear inactivatedAt and inactivatedBy
      retailerProfile.inactivatedAt = null;
      retailerProfile.inactivatedBy = null;
    }

    await retailerProfile.save();

    // Return updated profile
    const updatedProfile: IRetailerProfile = {
      _id: retailerProfile._id.toString(),
      userId: retailerProfile.userId.toString(),
      businessName: retailerProfile.businessName,
      address: retailerProfile.address,
      phone: retailerProfile.phone,
      uniqueSlug: retailerProfile.uniqueSlug,
      isApproved: retailerProfile.isApproved,
      approvedAt: retailerProfile.approvedAt || undefined,
      approvedBy: retailerProfile.approvedBy?.toString() || undefined,
      isActive: retailerProfile.isActive,
      inactivatedAt: retailerProfile.inactivatedAt || undefined,
      inactivatedBy: retailerProfile.inactivatedBy?.toString() || undefined,
      createdAt: retailerProfile.createdAt,
      updatedAt: retailerProfile.updatedAt,
    };

    return NextResponse.json(
      {
        success: true,
        data: updatedProfile,
      } as IApiResponse<IRetailerProfile>,
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating retailer active status:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update active status',
      } as IApiResponse,
      { status: 500 }
    );
  }
}

