/**
 * @swagger
 * /api/auth/google:
 *   post:
 *     summary: Authenticate with Google OAuth
 *     description: Exchange Google authorization code for JWT token and user information. Supports both mobile native and web OAuth flows.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *             properties:
 *               code:
 *                 type: string
 *                 description: Google authorization code or server auth code
 *                 example: "4/0AeanS..."
 *               redirectUri:
 *                 type: string
 *                 description: Redirect URI used when obtaining the code (optional for mobile)
 *                 example: "http://localhost:3000/callback"
 *     responses:
 *       200:
 *         description: Authentication successful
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
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Authentication failed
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
import { exchangeCodeForUserInfo } from "@/lib/google-auth";
import { generateToken } from "@/lib/jwt";
import User from "@/models/User";
import UserAuth from "@/models/UserAuth";
import type {
  IGoogleAuthRequest,
  IGoogleAuthResponse,
} from "@/types/auth.types";
import type { IUser } from "@/types/user.types";

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body: IGoogleAuthRequest = await request.json();

    // Validate authorization code
    if (!body.code) {
      return NextResponse.json(
        {
          success: false,
          error: "Authorization code is required",
        } as IGoogleAuthResponse,
        { status: 400 }
      );
    }

    // Exchange code for Google user information
    // Pass redirectUri if provided by mobile app
    let googleUserInfo;
    try {
      googleUserInfo = await exchangeCodeForUserInfo(
        body.code,
        body.redirectUri
      );
    } catch (error) {
      console.error("Google OAuth error:", error);

      // Handle specific validation errors with appropriate messages
      let errorMessage = "Failed to authenticate with Google";
      let statusCode = 401;

      if (error instanceof Error) {
        // Email-related errors - provide specific feedback
        if (error.message.includes("Email not provided")) {
          errorMessage =
            "Email permission required. Please allow access to your email.";
          statusCode = 403; // Forbidden - missing required permission
        } else if (error.message.includes("Email not verified")) {
          errorMessage =
            "Email must be verified by Google. Please verify your email and try again.";
          statusCode = 403;
        } else if (error.message.includes("Invalid email format")) {
          errorMessage =
            "Invalid email received from Google. Please contact support.";
          statusCode = 400; // Bad request
        } else if (error.message.includes("Google user ID not provided")) {
          errorMessage = "Unable to identify Google account. Please try again.";
          statusCode = 400;
        }
      }

      return NextResponse.json(
        { success: false, error: errorMessage } as IGoogleAuthResponse,
        { status: statusCode }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Check if user already exists by Google ID
    let userAuth = await UserAuth.findOne({ googleId: googleUserInfo.id });
    let user;

    if (userAuth) {
      // Existing user - fetch their public user data
      user = await User.findById(userAuth.userId);

      if (!user) {
        // Data inconsistency - recreate user
        user = await User.create({
          email: googleUserInfo.email,
          name: googleUserInfo.name,
          picture: googleUserInfo.picture,
        });

        // Update UserAuth with new userId
        userAuth.userId = user._id.toString();
        await userAuth.save();
      }
    } else {
      // New user - create both User and UserAuth documents

      // Check if user with this email already exists
      const existingUser = await User.findOne({ email: googleUserInfo.email });

      if (existingUser) {
        // User exists but not linked to Google - link them
        user = existingUser;
      } else {
        // Create new user
        user = await User.create({
          email: googleUserInfo.email,
          name: googleUserInfo.name,
          picture: googleUserInfo.picture,
        });
      }

      // Create UserAuth record
      userAuth = await UserAuth.create({
        userId: user._id.toString(),
        googleId: googleUserInfo.id,
        provider: "google",
      });
    }

    // Generate JWT token with userType
    const token = generateToken(user._id.toString(), user.userType);

    console.log("JWT token:", token);

    // Prepare safe user object to return (no sensitive data)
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
      } as IGoogleAuthResponse,
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in Google OAuth route:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" } as IGoogleAuthResponse,
      { status: 500 }
    );
  }
}
