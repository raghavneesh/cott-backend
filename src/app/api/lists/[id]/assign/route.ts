/**
 * @swagger
 * /api/lists/{id}/assign:
 *   post:
 *     summary: Assign a list to a retailer
 *     description: Assign a grocery list to a retailer. Only the list owner can assign lists. The retailer must be attached to the user's account. Once assigned, a list cannot be reassigned to another retailer.
 *     tags: [Lists, Retailers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: List ID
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
 *                 description: Retailer user ID
 *                 example: "507f1f77bcf86cd799439014"
 *     responses:
 *       200:
 *         description: List assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/List'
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
 *         description: Only list owner can assign lists, or retailer is not attached to user account
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: List or retailer not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: List already assigned to a retailer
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

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/auth-helpers";
import { isListOwner } from "@/lib/list-permissions";
import {
  isRetailerAttached,
  updateRetailerLastUsed,
  getRetailerProfile,
} from "@/lib/retailer-helpers";
import List from "@/models/List";
import User from "@/models/User";
import type { IAssignListToRetailerRequest } from "@/types/list.types";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const { id: listId } = params;

    // Validate list ID format
    if (!listId || typeof listId !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid list ID" },
        { status: 400 }
      );
    }

    // Check if user is the owner of this list
    const isOwner = await isListOwner(listId, userId);
    if (!isOwner) {
      return NextResponse.json(
        {
          success: false,
          error: "Only the list owner can assign lists to retailers",
        },
        { status: 403 }
      );
    }

    // Parse request body
    const body: IAssignListToRetailerRequest = await request.json();

    // Validate retailer ID
    if (!body.retailerId || typeof body.retailerId !== "string") {
      return NextResponse.json(
        { success: false, error: "Retailer ID is required" },
        { status: 400 }
      );
    }

    // Verify the retailer exists and is actually a retailer
    const retailer = await User.findOne({
      _id: body.retailerId,
      userType: "retailer",
    });

    if (!retailer) {
      return NextResponse.json(
        { success: false, error: "Retailer not found" },
        { status: 404 }
      );
    }

    // Check if retailer is attached to user's account
    // Users can only assign lists to retailers they have attached
    // Note: Future scope - could auto-attach retailer here if needed
    const retailerIsAttached = await isRetailerAttached(
      userId,
      body.retailerId
    );
    if (!retailerIsAttached) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You must attach this retailer to your account before assigning lists. Use the attach retailer API endpoint first.",
        },
        { status: 403 }
      );
    }

    // Check if retailer is approved and active
    // Only approved and active retailers can receive new list assignments
    const retailerProfile = await getRetailerProfile(body.retailerId);
    if (!retailerProfile) {
      return NextResponse.json(
        { success: false, error: "Retailer profile not found" },
        { status: 404 }
      );
    }

    if (!retailerProfile.isApproved) {
      return NextResponse.json(
        {
          success: false,
          error:
            "This retailer is not approved and cannot receive new list assignments",
        },
        { status: 403 }
      );
    }

    if (!retailerProfile.isActive) {
      return NextResponse.json(
        {
          success: false,
          error:
            "This retailer is inactive and cannot receive new list assignments",
        },
        { status: 403 }
      );
    }

    // Find the list
    const list = await List.findById(listId);
    if (!list) {
      return NextResponse.json(
        { success: false, error: "List not found" },
        { status: 404 }
      );
    }

    // Check if list is already assigned to a retailer
    if (list.assignedRetailerId) {
      return NextResponse.json(
        {
          success: false,
          error:
            "List is already assigned to a retailer and cannot be reassigned",
        },
        { status: 409 }
      );
    }

    // Assign list to retailer and set initial status
    list.assignedRetailerId = body.retailerId;
    list.retailerStatus = "Received"; // Set initial status when assigned
    list.assignedAt = new Date(); // Set timestamp when list is assigned to retailer

    // Save the list
    await list.save();

    // Update the lastUsed timestamp for the attached retailer
    // This allows sorting retailers by most recently used
    await updateRetailerLastUsed(userId, body.retailerId);

    return NextResponse.json({ success: true, data: list });
  } catch (error) {
    console.error("Error assigning list to retailer:", error);
    return NextResponse.json(
      { success: false, error: "Failed to assign list to retailer" },
      { status: 500 }
    );
  }
}
