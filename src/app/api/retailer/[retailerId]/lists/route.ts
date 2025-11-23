/**
 * Retailer Lists API Route
 * Handles fetching all lists assigned to a retailer
 *
 * GET /api/retailer/[retailerId]/lists
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 50, max: 100)
 * - status: Filter by retailerStatus (Received, Picking, Ready, Completed)
 * Returns: { success: true, data: { lists: IList[], total: number, page: number, limit: number, hasMore: boolean } }
 */

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/auth-helpers";
import {
  getRetailerUserId,
  validateRetailerAccess,
  getRetailerProfile,
} from "@/lib/retailer-helpers";
import List from "@/models/List";
import type { IListsResponse } from "@/types/list.types";

export async function GET(
  request: NextRequest,
  { params }: { params: { retailerId: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const authenticatedUserId = getAuthenticatedUserId(request);
    if (!authenticatedUserId) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const { retailerId } = params;

    // Get actual retailer user ID from slug or ID
    const actualRetailerId = await getRetailerUserId(retailerId);
    if (!actualRetailerId) {
      return NextResponse.json(
        { success: false, error: "Retailer not found" },
        { status: 404 }
      );
    }

    // Verify authenticated user is the retailer
    if (authenticatedUserId !== actualRetailerId) {
      return NextResponse.json(
        { success: false, error: "Access denied" },
        { status: 403 }
      );
    }

    // Check if retailer is approved
    // Unapproved retailers cannot access any lists
    const retailerProfile = await getRetailerProfile(actualRetailerId);
    if (!retailerProfile) {
      return NextResponse.json(
        { success: false, error: "Retailer profile not found" },
        { status: 404 }
      );
    }

    if (!retailerProfile.isApproved) {
      // Return empty lists array for unapproved retailers
      return NextResponse.json({
        success: true,
        data: {
          lists: [],
          total: 0,
          page: 1,
          limit: 50,
          hasMore: false,
        } as IListsResponse,
      });
    }

    // Inactive retailers can still see their existing lists (no filtering needed here)

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "50"))
    );
    const status = searchParams.get("status") as
      | "Received"
      | "Picking"
      | "Ready"
      | "Completed"
      | null;

    // Build query
    const query: any = {
      assignedRetailerId: actualRetailerId,
      isArchived: false, // Only show active lists
    };

    // Add status filter if provided
    if (status) {
      const validStatuses = ["Received", "Picking", "Ready", "Completed"];
      if (validStatuses.includes(status)) {
        query.retailerStatus = status;
      }
    }

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const lists = await List.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const total = await List.countDocuments(query);

    // Calculate pagination info
    const hasMore = skip + lists.length < total;

    const response: IListsResponse = {
      lists,
      total,
      page,
      limit,
      hasMore,
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error("Error fetching retailer lists:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch lists" },
      { status: 500 }
    );
  }
}
