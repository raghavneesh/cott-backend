/**
 * @swagger
 * /api/retailer/{retailerId}/qr-code:
 *   get:
 *     summary: Generate QR code for retailer (Retailer/Admin only)
 *     description: Generate a QR code with deep link (dorii://retailer/{slug}) for the retailer. Only the retailer themselves or admins can access this.
 *     tags: [Retailers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: retailerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Retailer user ID
 *       - in: query
 *         name: size
 *         schema:
 *           type: integer
 *           minimum: 128
 *           maximum: 2048
 *           default: 512
 *         description: QR code size in pixels (width and height)
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [png, svg]
 *           default: png
 *         description: QR code format (png or svg)
 *     responses:
 *       200:
 *         description: QR code generated successfully
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *           image/svg+xml:
 *             schema:
 *               type: string
 *       400:
 *         description: Invalid request parameters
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
 *         description: Access denied - only retailer themselves or admins can access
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

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import {
  getAuthenticatedUserId,
  getAuthenticatedUserType,
} from "@/lib/auth-helpers";
import { getRetailerUserId, getRetailerProfile } from "@/lib/retailer-helpers";
import { generateQRCode, generateRetailerDeepLink } from "@/lib/qr-code";
import type { IApiResponse } from "@/types/api.types";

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
        { success: false, error: "Authentication required" } as IApiResponse,
        { status: 401 }
      );
    }

    const userType = getAuthenticatedUserType(request);
    const { retailerId } = params;

    // Get actual retailer user ID from slug or ID
    const actualRetailerId = await getRetailerUserId(retailerId);
    if (!actualRetailerId) {
      return NextResponse.json(
        { success: false, error: "Retailer not found" } as IApiResponse,
        { status: 404 }
      );
    }

    // Verify access: Only retailer themselves or admins can generate QR code
    if (authenticatedUserId !== actualRetailerId && userType !== "admin") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Access denied. Only the retailer or admins can generate QR codes.",
        } as IApiResponse,
        { status: 403 }
      );
    }

    // Get retailer profile to access uniqueSlug
    const retailerProfile = await getRetailerProfile(actualRetailerId);
    if (!retailerProfile) {
      return NextResponse.json(
        {
          success: false,
          error: "Retailer profile not found",
        } as IApiResponse,
        { status: 404 }
      );
    }

    if (!retailerProfile.uniqueSlug) {
      return NextResponse.json(
        {
          success: false,
          error: "Retailer slug not found",
        } as IApiResponse,
        { status: 404 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const size = Math.min(
      2048,
      Math.max(128, parseInt(searchParams.get("size") || "512"))
    );
    const format = (searchParams.get("format") || "png") as "png" | "svg";

    // Generate deep link
    const deepLink = generateRetailerDeepLink(retailerProfile.uniqueSlug);

    // Generate QR code
    const qrBuffer = await generateQRCode(deepLink, {
      size,
      format,
      errorCorrectionLevel: "M",
      margin: 4,
    });

    // Set appropriate headers
    const contentType = format === "png" ? "image/png" : "image/svg+xml";
    const headers = new Headers();
    headers.set("Content-Type", contentType);
    headers.set("Cache-Control", "public, max-age=3600"); // Cache for 1 hour
    headers.set(
      "Content-Disposition",
      `inline; filename="${retailerProfile.uniqueSlug}-qr-code.${format}"`
    );

    // Return QR code image
    return new NextResponse(qrBuffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Error generating QR code:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to generate QR code",
      } as IApiResponse,
      { status: 500 }
    );
  }
}
