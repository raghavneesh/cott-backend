/**
 * @swagger
 * /api/lists:
 *   get:
 *     summary: Get all lists for authenticated user
 *     description: Fetch all lists owned by or shared with the authenticated user, with pagination and search support
 *     tags: [Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *           maximum: 100
 *         description: Items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for list names
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, createdAt, updatedAt]
 *           default: updatedAt
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *       - in: query
 *         name: includeArchived
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include archived lists
 *     responses:
 *       200:
 *         description: Lists retrieved successfully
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
 *                     lists:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/List'
 *                     total:
 *                       type: integer
 *                       example: 10
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 50
 *                     hasMore:
 *                       type: boolean
 *                       example: false
 *       401:
 *         description: Authentication required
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
 *     summary: Create a new list
 *     description: Create a new grocery list for the authenticated user
 *     tags: [Lists]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Weekly Groceries"
 *               color:
 *                 type: string
 *                 pattern: '^#[0-9A-Fa-f]{6}$'
 *                 example: "#FF5733"
 *               icon:
 *                 type: string
 *                 example: "shopping-cart"
 *     responses:
 *       201:
 *         description: List created successfully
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
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import List from '@/models/List';
import type { ICreateListRequest, IListsResponse } from '@/types/list.types';

/**
 * GET /api/lists
 * Fetch all lists for the authenticated user with embedded items
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 50, max: 100)
 * - search: Search term for list names
 * - sortBy: Sort field ('name', 'createdAt', 'updatedAt') (default: 'updatedAt')
 * - sortOrder: Sort direction ('asc', 'desc') (default: 'desc')
 * - includeArchived: Include archived lists (default: false)
 */
export async function GET(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')));
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'updatedAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const includeArchived = searchParams.get('includeArchived') === 'true';

    // Validate sortBy parameter
    const validSortFields = ['name', 'createdAt', 'updatedAt'];
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'updatedAt';
    const finalSortOrder = sortOrder === 'asc' ? 1 : -1;

    // Build query
    const query: any = {
      $or: [
        { userId }, // Lists owned by user
        { 'sharedWith.userId': userId } // Lists shared with user
      ]
    };

    // Add search filter
    if (search) {
      query.$and = [
        {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { 'items.text': { $regex: search, $options: 'i' } }
          ]
        }
      ];
    }

    // Add archived filter
    if (!includeArchived) {
      query.isArchived = false;
    }

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const lists = await List.find(query)
      .sort({ [finalSortBy]: finalSortOrder })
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
      hasMore
    };

    return NextResponse.json({ success: true, data: response });

  } catch (error) {
    console.error('Error fetching lists:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch lists' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lists
 * Create a new list for the authenticated user
 * 
 * Request Body:
 * - name: List name (required)
 * - color: Optional hex color code
 * - icon: Optional icon name
 */
export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectToDatabase();

    // Get authenticated user ID from middleware
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Parse request body
    const body: ICreateListRequest = await request.json();

    // Validate required fields
    if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'List name is required' },
        { status: 400 }
      );
    }

    // Validate optional fields
    if (body.color && !/^#[0-9A-Fa-f]{6}$/.test(body.color)) {
      return NextResponse.json(
        { success: false, error: 'Color must be a valid hex color code' },
        { status: 400 }
      );
    }

    // Validate items if provided (should be empty array for new lists, but check anyway)
    // Ensure all items have valid IDs before creating the list
    if (body.items && Array.isArray(body.items)) {
      for (let i = 0; i < body.items.length; i++) {
        const item = body.items[i];
        if (!item.id || item.id === null || item.id === undefined || item.id.trim() === '') {
          return NextResponse.json(
            { success: false, error: `Item at index ${i} is missing a valid ID` },
            { status: 400 }
          );
        }
      }
      
      // Check for duplicate IDs within the provided items
      const itemIds = body.items.map(item => item.id).filter(Boolean);
      const uniqueIds = new Set(itemIds);
      if (itemIds.length !== uniqueIds.size) {
        return NextResponse.json(
          { success: false, error: 'Duplicate item IDs found in the request' },
          { status: 400 }
        );
      }
    }

    // Create new list
    // Note: Pre-save middleware will ensure all items have IDs if any are missing
    const list = await List.create({
      name: body.name.trim(),
      userId,
      items: body.items || [],
      color: body.color,
      icon: body.icon,
      isArchived: false,
      sharedWith: []
    });

    return NextResponse.json(
      { success: true, data: list },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating list:', error);
    
    // Handle duplicate name error
    if (error instanceof Error && error.message.includes('duplicate')) {
      return NextResponse.json(
        { success: false, error: 'A list with this name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to create list' },
      { status: 500 }
    );
  }
}
