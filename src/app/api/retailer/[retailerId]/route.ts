/**
 * Retailer Profile API Route
 * Handles fetching retailer profile information
 * 
 * GET /api/retailer/[retailerId]
 * Supports both retailer user ID and unique slug
 * Returns: { success: true, data: IRetailerProfile } or error
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getRetailerProfile, getRetailerProfileBySlug } from '@/lib/retailer-helpers';

export async function GET(
  request: NextRequest,
  { params }: { params: { retailerId: string } }
) {
  try {
    // Connect to database
    await connectToDatabase();

    const { retailerId } = params;

    // Validate retailer ID format
    if (!retailerId || typeof retailerId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid retailer identifier' },
        { status: 400 }
      );
    }

    // Try to get profile by slug first (more common use case)
    let profile = await getRetailerProfileBySlug(retailerId);

    // If not found by slug, try by user ID
    if (!profile) {
      profile = await getRetailerProfile(retailerId);
    }

    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Retailer not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: profile });

  } catch (error) {
    console.error('Error fetching retailer profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch retailer profile' },
      { status: 500 }
    );
  }
}

