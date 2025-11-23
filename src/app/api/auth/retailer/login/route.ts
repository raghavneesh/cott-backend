/**
 * @swagger
 * /api/auth/retailer/login:
 *   post:
 *     summary: Login as a retailer
 *     description: Authenticate retailer with email and password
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
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "retailer@example.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "securePassword123"
 *     responses:
 *       200:
 *         description: Login successful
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
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Invalid email or password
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
import { comparePassword } from "@/lib/password";
import { generateToken } from "@/lib/jwt";
import User from "@/models/User";
import UserAuth from "@/models/UserAuth";
import RetailerProfile from "@/models/RetailerProfile";
import type {
  IRetailerLoginRequest,
  IRetailerAuthResponse,
} from "@/types/auth.types";
import type { IUser } from "@/types/user.types";

export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Parse request body
    const body: IRetailerLoginRequest = await request.json();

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

    // Find user by email and verify they are a retailer
    const user = await User.findOne({
      email: body.email.toLowerCase(),
      userType: "retailer",
    });

    if (!user) {
      // Don't reveal if email exists or not (security best practice)
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email or password",
        } as IRetailerAuthResponse,
        { status: 401 }
      );
    }

    // Find user auth record with password hash
    const userAuth = await UserAuth.findOne({
      userId: user._id.toString(),
      provider: "email",
    }).select("+passwordHash"); // Explicitly select passwordHash

    if (!userAuth || !userAuth.passwordHash) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email or password",
        } as IRetailerAuthResponse,
        { status: 401 }
      );
    }

    // Verify password
    const isPasswordValid = await comparePassword(
      body.password,
      userAuth.passwordHash
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email or password",
        } as IRetailerAuthResponse,
        { status: 401 }
      );
    }

    // Generate JWT token with userType
    const token = generateToken(user._id.toString(), user.userType);

    // Fetch retailer profile to get approval and active status
    let isApproved = false;
    let isActive = false;
    
    if (user.retailerProfileId) {
      const retailerProfile = await RetailerProfile.findById(user.retailerProfileId).lean();
      if (retailerProfile) {
        isApproved = retailerProfile.isApproved || false;
        isActive = retailerProfile.isActive || false;
      }
    }

    // Prepare safe user object to return
    const safeUser: IUser & { isApproved?: boolean; isActive?: boolean } = {
      _id: user._id.toString(),
      email: user.email,
      name: user.name,
      picture: user.picture,
      userType: user.userType,
      retailerProfileId: user.retailerProfileId?.toString(),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      isApproved,
      isActive,
    };

    // Return success response
    return NextResponse.json(
      {
        success: true,
        token,
        user: safeUser as IUser,
        retailerStatus: {
          isApproved,
          isActive,
        },
      } as IRetailerAuthResponse & { retailerStatus?: { isApproved: boolean; isActive: boolean } },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in retailer login:", error);
    return NextResponse.json(
      { success: false, error: "Failed to login" } as IRetailerAuthResponse,
      { status: 500 }
    );
  }
}
