# Middleware Authentication Pattern

This document explains how authentication is handled using Next.js middleware for protected routes.

## Overview

Instead of verifying JWT tokens in every route handler, we use **middleware** to handle authentication once. This is more efficient and follows the DRY principle.

## How It Works

```
┌─────────────────┐
│  Client Request │
│  with JWT Token │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Middleware    │  1. Extracts JWT from Authorization header
│  (runs first)   │  2. Verifies token validity
└────────┬────────┘  3. Sets x-user-id header
         │           4. Passes request to route
         ▼
┌─────────────────┐
│  Route Handler  │  5. Reads x-user-id from header
│  (your code)    │  6. Fetches user from database
└────────┬────────┘  7. Returns response
         │
         ▼
┌─────────────────┐
│  Client Response│
└─────────────────┘
```

## Benefits

✅ **No Duplicate Verification** - Token verified once by middleware  
✅ **Cleaner Code** - Routes focus on business logic, not auth  
✅ **Consistent Security** - All protected routes use same auth logic  
✅ **Better Performance** - Single verification per request  
✅ **Easier to Maintain** - Auth logic in one place  

## Protected Routes Configuration

In `src/middleware.ts`:

```typescript
// Routes that require authentication
const protectedApiRoutes = [
  '/api/auth/me',
  '/api/posts',        // Your future routes
  '/api/profile',
  // Add more as you build them
];
```

## Special Cases (Not Protected)

These routes are intentionally **NOT** protected by middleware:

- **`/api/auth/google`** - Initial authentication endpoint
- **`/api/auth/verify`** - Specifically for verifying tokens (special case)

## Writing Protected Route Handlers

### Method 1: Using Helper Function (Recommended)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import User from '@/models/User';

export async function GET(request: NextRequest) {
  try {
    // Get user ID from middleware (token already verified)
    const userId = getAuthenticatedUserId(request);
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Use the user ID to fetch data
    const user = await User.findById(userId);
    
    return NextResponse.json({ data: user });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

### Method 2: Using requireAuthentication (Alternative)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { requireAuthentication } from '@/lib/auth-helpers';
import User from '@/models/User';

export async function GET(request: NextRequest) {
  try {
    // This will throw if not authenticated
    const userId = requireAuthentication(request);
    
    // If we get here, user is authenticated
    const user = await User.findById(userId);
    
    return NextResponse.json({ data: user });
  } catch (error) {
    if (error.message.includes('not authenticated')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

### Method 3: Direct Header Access (Not Recommended)

```typescript
// ❌ Avoid this - use helper functions instead
const userId = request.headers.get('x-user-id');
```

## Example: Creating a New Protected Route

Let's create a hypothetical `/api/posts` endpoint:

### Step 1: Add to Middleware

```typescript
// src/middleware.ts
const protectedApiRoutes = [
  '/api/auth/me',
  '/api/posts',  // ← Add your new route
];
```

### Step 2: Create Route Handler

```typescript
// src/app/api/posts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import { connectToDatabase } from '@/lib/mongodb';
import Post from '@/models/Post';

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user ID from middleware
    const userId = getAuthenticatedUserId(request);
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Connect to database
    await connectToDatabase();
    
    // Fetch user's posts
    const posts = await Post.find({ userId });
    
    return NextResponse.json({
      success: true,
      data: posts,
    });
  } catch (error) {
    console.error('Error fetching posts:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    const userId = getAuthenticatedUserId(request);
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get request body
    const body = await request.json();
    
    // Connect to database
    await connectToDatabase();
    
    // Create new post
    const post = await Post.create({
      userId,
      title: body.title,
      content: body.content,
    });
    
    return NextResponse.json({
      success: true,
      data: post,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

That's it! No need to:
- ❌ Import JWT utilities
- ❌ Extract token from header
- ❌ Verify token signature
- ❌ Check token expiration

Middleware handles all of that! ✅

## Why `/api/auth/verify` Is Different

The `/api/auth/verify` endpoint is a **special case** - it's specifically designed to verify tokens, so it needs to:

1. Accept potentially invalid tokens
2. Return specific error messages about token validity
3. Not be protected (it's the verification endpoint itself!)

So it still does explicit token verification:

```typescript
// src/app/api/auth/verify/route.ts
export async function GET(request: NextRequest) {
  // Extract token
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);
  
  if (!token) {
    return NextResponse.json({ error: 'No token provided' }, { status: 401 });
  }
  
  // Verify token
  const payload = verifyToken(token);
  
  if (!payload) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
  
  // Return user info
  // ...
}
```

## Testing Protected Routes

### Test 1: Valid Token ✅

```bash
# Get a valid token first
TOKEN="your-jwt-token-here"

# Call protected endpoint
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"

# Expected: 200 with user data
```

### Test 2: Invalid Token ❌

```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer invalid-token"

# Expected: 401 Unauthorized
```

### Test 3: Missing Token ❌

```bash
curl -X GET http://localhost:3000/api/auth/me

# Expected: 401 Unauthorized
```

## Middleware Flow Diagram

```
Request → Is route protected?
           │
           ├─ No ──→ Allow (no auth check)
           │
           └─ Yes ──→ Has valid token?
                      │
                      ├─ No ──→ Return 401
                      │
                      └─ Yes ──→ Set x-user-id header
                                 │
                                 └──→ Pass to route handler
```

## Common Mistakes to Avoid

### ❌ Don't verify token in protected routes

```typescript
// Bad - duplicates middleware work
export async function GET(request: NextRequest) {
  const token = extractTokenFromHeader(request.headers.get('authorization'));
  const payload = verifyToken(token); // ❌ Middleware already did this!
  // ...
}
```

```typescript
// Good - use user ID from middleware
export async function GET(request: NextRequest) {
  const userId = getAuthenticatedUserId(request); // ✅ Read from header
  // ...
}
```

### ❌ Don't forget to add routes to middleware config

```typescript
// Bad - route not protected
// src/middleware.ts
const protectedApiRoutes = [
  '/api/auth/me',
  // Forgot to add /api/posts!
];

// Your /api/posts route will NOT be protected!
```

```typescript
// Good - explicitly list protected routes
const protectedApiRoutes = [
  '/api/auth/me',
  '/api/posts', // ✅ Added to list
];
```

### ❌ Don't protect authentication endpoints

```typescript
// Bad - would create infinite loop
const protectedApiRoutes = [
  '/api/auth/google', // ❌ This is for logging IN!
  '/api/auth/verify', // ❌ This is for CHECKING tokens!
  '/api/auth/me',
];
```

```typescript
// Good - only protect endpoints that need auth
const protectedApiRoutes = [
  '/api/auth/me',     // ✅ Needs auth
  '/api/posts',       // ✅ Needs auth
  // auth/google and auth/verify are NOT protected
];
```

## Performance Benefits

**Without Middleware (Old Way):**
```
Every protected route:
1. Import JWT utilities
2. Extract token
3. Verify signature   } Same code
4. Check expiration   } repeated
5. Parse payload      } everywhere!
6. Do business logic
```

**With Middleware (Current Way):**
```
Middleware (once):
1. Extract token
2. Verify signature   } Done once
3. Check expiration   } per request
4. Set user ID header }

Each route:
1. Read user ID       } Simple!
2. Do business logic  } Clean!
```

## Security Considerations

✅ **Centralized Auth** - One place to update security logic  
✅ **Consistent Checks** - All protected routes use same validation  
✅ **Early Rejection** - Invalid tokens rejected before reaching route  
✅ **No Bypass** - Can't accidentally forget to check auth  

## Summary

1. **Middleware verifies tokens** for all protected routes
2. **Routes read user ID** from `x-user-id` header
3. Use **helper functions** (`getAuthenticatedUserId()`) for clean code
4. **Add new routes** to middleware config
5. **Don't protect** auth endpoints (`/api/auth/google`, `/api/auth/verify`)

This pattern makes your authentication code:
- More efficient (verify once, not repeatedly)
- Easier to maintain (one place for auth logic)
- Harder to mess up (can't forget to verify token)
- Cleaner to read (routes focus on business logic)

Happy coding! 🚀

