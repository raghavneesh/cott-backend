/**
 * @swagger
 * /api/auth/retailer/register:
 *   post:
 *     summary: Register a new retailer
 *     description: Create a new retailer account with email and password authentication
 *     tags: [Authentication, Retailers]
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
 *         description: Retailer registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 token:
 *                   type: string
 *                   description: JWT token for authenticated requests
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Invalid request or validation error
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
import { hashPassword } from "@/lib/password";
import { generateToken } from "@/lib/jwt";
import User from "@/models/User";
import UserAuth from "@/models/UserAuth";
import RetailerProfile from "@/models/RetailerProfile";
import type {
  IRetailerRegisterRequest,
  IRetailerAuthResponse,
} from "@/types/auth.types";
import type { IUser } from "@/types/user.types";

export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Parse request body
    const body: IRetailerRegisterRequest = await request.json();

    // Validate required fields
    if (!body.email || typeof body.email !== "string") {
      return NextResponse.json(
        { success: false, error: "Email is required" } as IRetailerAuthResponse,
        { status: 400 }
      );
    }

    if (!body.password || typeof body.password !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Password is required",
        } as IRetailerAuthResponse,
        { status: 400 }
      );
    }

    if (
      !body.name ||
      typeof body.name !== "string" ||
      body.name.trim().length === 0
    ) {
      return NextResponse.json(
        { success: false, error: "Name is required" } as IRetailerAuthResponse,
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
        } as IRetailerAuthResponse,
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
        } as IRetailerAuthResponse,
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
        } as IRetailerAuthResponse,
        { status: 400 }
      );
    }

    // Validate password length
    if (body.password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must be at least 8 characters long",
        } as IRetailerAuthResponse,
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
        } as IRetailerAuthResponse,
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
        } as IRetailerAuthResponse,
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
        } as IRetailerAuthResponse,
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
    // Note: googleId is not set for email authentication (it's optional in schema)
    await UserAuth.create({
      userId: user._id.toString(),
      passwordHash,
      provider: "email",
      // googleId is intentionally omitted for email authentication
    });

    // Generate JWT token with userType
    const token = generateToken(user._id.toString(), user.userType);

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

    // Return success response
    return NextResponse.json(
      {
        success: true,
        token,
        user: safeUser,
      } as IRetailerAuthResponse,
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in retailer registration:", error);

    // Handle duplicate key errors
    if (error instanceof Error && error.message.includes("duplicate")) {
      return NextResponse.json(
        {
          success: false,
          error: "Email or slug already exists",
        } as IRetailerAuthResponse,
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Failed to register retailer",
      } as IRetailerAuthResponse,
      { status: 500 }
    );
  }
}
