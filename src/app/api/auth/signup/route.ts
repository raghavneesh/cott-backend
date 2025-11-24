/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new user
 *     description: Create a new user account with email and password authentication
 *     tags: [Authentication, Users]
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
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: "securePassword123"
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *     responses:
 *       201:
 *         description: User registered successfully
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
 *         description: Email already exists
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
import type {
  IUserSignupRequest,
  IUserSignupResponse,
} from "@/types/auth.types";
import type { IUser } from "@/types/user.types";

export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Parse request body
    const body: IUserSignupRequest = await request.json();

    // Validate required fields
    if (!body.email || typeof body.email !== "string") {
      return NextResponse.json(
        { success: false, error: "Email is required" } as IUserSignupResponse,
        { status: 400 }
      );
    }

    if (!body.password || typeof body.password !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Password is required",
        } as IUserSignupResponse,
        { status: 400 }
      );
    }

    if (
      !body.name ||
      typeof body.name !== "string" ||
      body.name.trim().length === 0
    ) {
      return NextResponse.json(
        { success: false, error: "Name is required" } as IUserSignupResponse,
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
        } as IUserSignupResponse,
        { status: 400 }
      );
    }

    // Validate password length
    if (body.password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must be at least 8 characters long",
        } as IUserSignupResponse,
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
        } as IUserSignupResponse,
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(body.password);

    // Create user
    const user = await User.create({
      email: body.email.toLowerCase(),
      name: body.name.trim(),
      userType: "regular",
    });

    // Create user auth record for email/password authentication
    // Note: googleId is not set for email authentication (it's optional in schema)
    await UserAuth.create({
      userId: user._id.toString(),
      passwordHash,
      provider: "email",
      // googleId is intentionally omitted for email authentication
    });

    // Generate JWT token
    const token = generateToken(user._id.toString(), user.userType);

    // Prepare safe user object to return
    const safeUser: IUser = {
      _id: user._id.toString(),
      email: user.email,
      name: user.name,
      picture: user.picture,
      userType: user.userType,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    // Return success response
    return NextResponse.json(
      {
        success: true,
        token,
        user: safeUser,
      } as IUserSignupResponse,
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in user signup:", error);

    // Handle duplicate key errors
    if (error instanceof Error && error.message.includes("duplicate")) {
      return NextResponse.json(
        {
          success: false,
          error: "Email already exists",
        } as IUserSignupResponse,
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Failed to signup user",
      } as IUserSignupResponse,
      { status: 500 }
    );
  }
}
