/**
 * Swagger API Documentation Route
 * Serves the OpenAPI JSON specification
 * 
 * GET /api/docs
 * Returns: OpenAPI 3.0 JSON specification
 */

import { NextResponse } from 'next/server';
import { swaggerSpec } from '@/lib/swagger';

export async function GET() {
  try {
    return NextResponse.json(swaggerSpec);
  } catch (error) {
    console.error('Error generating Swagger spec:', error);
    return NextResponse.json(
      { error: 'Failed to generate API documentation' },
      { status: 500 }
    );
  }
}

