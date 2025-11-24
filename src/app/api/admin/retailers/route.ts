/**
 * @swagger
 * /api/admin/retailers:
 *   get:
 *     summary: Get all retailers (Admin only)
 *     description: Retrieve a paginated list of all retailers with combined User and RetailerProfile data
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for business name or email
 *     responses:
 *       200:
 *         description: List of retailers retrieved successfully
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
 *                     retailers:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                           email:
 *                             type: string
 *                           name:
 *                             type: string
 *                           businessName:
 *                             type: string
 *                           address:
 *                             type: string
 *                           phone:
 *                             type: string
 *                           uniqueSlug:
 *                             type: string
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           updatedAt:
 *                             type: string
 *                             format: date-time
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     hasMore:
 *                       type: boolean
 *       401:
 *         description: Unauthorized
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
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *   post:
 *     summary: Add a new retailer (Admin only)
 *     description: Create a new retailer account with email and password. Admin provides all details including password.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *               - businessName
 *               - uniqueSlug
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "retailer@example.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: "securePassword123"
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               businessName:
 *                 type: string
 *                 example: "ABC Grocery Store"
 *               address:
 *                 type: string
 *                 example: "123 Main St, City, State 12345"
 *               phone:
 *                 type: string
 *                 example: "+1234567890"
 *               uniqueSlug:
 *                 type: string
 *                 pattern: '^[a-z0-9-]+$'
 *                 description: Unique URL slug for retailer (lowercase letters, numbers, hyphens only)
 *                 example: "abc-grocery-store"
 *     responses:
 *       201:
 *         description: Retailer created successfully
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
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     retailerProfile:
 *                       $ref: '#/components/schemas/RetailerProfile'
 *       400:
 *         description: Invalid request or validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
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
 *       409:
 *         description: Email or slug already exists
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
import { requireAdmin } from "@/lib/auth-helpers";
import { hashPassword } from "@/lib/password";
import User from "@/models/User";
import UserAuth from "@/models/UserAuth";
import RetailerProfile from "@/models/RetailerProfile";
import type {
  IAdminAddRetailerRequest,
  IAdminAddRetailerResponse,
} from "@/types/auth.types";
import type { IUser, IRetailerProfile } from "@/types/user.types";

/**
 * GET /api/admin/retailers
 * Get all retailers with pagination
 */
export async function GET(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Verify admin access
    try {
      requireAdmin(request);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("not authenticated")
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Authentication required",
          } as IAdminAddRetailerResponse,
          { status: 401 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          error: "Admin access required",
        } as IAdminAddRetailerResponse,
        { status: 403 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "50"))
    );
    const search = searchParams.get("search")?.trim();

    // Build query
    const query: any = {};
    if (search) {
      query.$or = [
        { businessName: { $regex: search, $options: "i" } },
        { uniqueSlug: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const retailers = await RetailerProfile.find(query)
      .skip(skip)
      .limit(limit)
      .populate("userId", ["_id", "email", "name", "picture", "userType"])
      .populate("approvedBy", ["_id", "name", "email"])
      .populate("inactivatedBy", ["_id", "name", "email"])
      .lean();
    const total = await RetailerProfile.countDocuments(query);

    // Calculate pagination info
    const hasMore = skip + retailers.length < total;

    return NextResponse.json({
      success: true,
      data: {
        retailers,
        total,
        page,
        limit,
        hasMore,
      },
    });
  } catch (error) {
    console.error("Error fetching retailers:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch retailers" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/retailers
 * Add a new retailer
 */
export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Verify admin access
    try {
      requireAdmin(request);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("not authenticated")
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Authentication required",
          } as IAdminAddRetailerResponse,
          { status: 401 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          error: "Admin access required",
        } as IAdminAddRetailerResponse,
        { status: 403 }
      );
    }

    // Parse request body
    const body: IAdminAddRetailerRequest = await request.json();

    // Validate required fields
    if (!body.email || typeof body.email !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Email is required",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    if (!body.password || typeof body.password !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Password is required",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    if (
      !body.name ||
      typeof body.name !== "string" ||
      body.name.trim().length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Name is required",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    if (
      !body.businessName ||
      typeof body.businessName !== "string" ||
      body.businessName.trim().length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Business name is required",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    if (
      !body.uniqueSlug ||
      typeof body.uniqueSlug !== "string" ||
      body.uniqueSlug.trim().length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Unique slug is required",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email format",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    // Validate password length
    if (body.password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must be at least 8 characters long",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    // Validate slug format (lowercase letters, numbers, and hyphens only)
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(body.uniqueSlug.toLowerCase())) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Slug can only contain lowercase letters, numbers, and hyphens",
        } as IAdminAddRetailerResponse,
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingUser = await User.findOne({
      email: body.email.toLowerCase(),
    });
    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Email already registered",
        } as IAdminAddRetailerResponse,
        { status: 409 }
      );
    }

    // Check if slug already exists
    const existingSlug = await RetailerProfile.findOne({
      uniqueSlug: body.uniqueSlug.toLowerCase(),
    });
    if (existingSlug) {
      return NextResponse.json(
        {
          success: false,
          error: "Slug already taken",
        } as IAdminAddRetailerResponse,
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(body.password);

    // Create user
    const user = await User.create({
      email: body.email.toLowerCase(),
      name: body.name.trim(),
      userType: "retailer",
    });

    // Create retailer profile with default approval and active status (both false)
    const retailerProfile = await RetailerProfile.create({
      userId: user._id,
      businessName: body.businessName.trim(),
      address: body.address?.trim(),
      phone: body.phone?.trim(),
      uniqueSlug: body.uniqueSlug.toLowerCase().trim(),
      isApproved: false,
      isActive: false,
    });

    // Update user with retailer profile ID
    user.retailerProfileId = retailerProfile._id;
    await user.save();

    // Create user auth record for email/password authentication
    await UserAuth.create({
      userId: user._id.toString(),
      passwordHash,
      provider: "email",
    });

    // Prepare safe user object to return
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

    // Prepare safe retailer profile object to return
    const safeProfile: IRetailerProfile = {
      _id: retailerProfile._id.toString(),
      userId: retailerProfile.userId.toString(),
      businessName: retailerProfile.businessName,
      address: retailerProfile.address,
      phone: retailerProfile.phone,
      uniqueSlug: retailerProfile.uniqueSlug,
      createdAt: retailerProfile.createdAt,
      updatedAt: retailerProfile.updatedAt,
    };

    // Return success response
    return NextResponse.json(
      {
        success: true,
        data: {
          user: safeUser,
          retailerProfile: safeProfile,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding retailer:", error);

    // Handle duplicate key errors
    if (error instanceof Error && error.message.includes("duplicate")) {
      return NextResponse.json(
        {
          success: false,
          error: "Email or slug already exists",
        } as IAdminAddRetailerResponse,
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Failed to add retailer",
      } as IAdminAddRetailerResponse,
      { status: 500 }
    );
  }
}
