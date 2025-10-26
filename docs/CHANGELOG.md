# Changelog

All notable changes to this project are documented here.

## [Latest] - Grocery Lists API with Background Sync

### Added - Complete Grocery Lists System

- ✅ **Comprehensive grocery lists API** with embedded list items
  - Full CRUD operations for lists and items
  - Soft delete with `isArchived` flag for recovery
  - Search and pagination support
  - Item reordering functionality

- ✅ **Background sync system** for offline-first mobile apps
  - Bulk sync endpoint (`POST /api/sync/bulk`) for processing all changes
  - Incremental sync endpoint (`GET /api/sync/changes`) for fetching updates
  - Conflict detection and resolution system
  - Support for offline operations with sync queue

- ✅ **List sharing and collaboration** features
  - Share lists with other users by email
  - Read/write permission levels
  - View lists shared with current user
  - Remove sharing access (owner only)

- ✅ **Advanced data models** with embedded items
  - `List` model with embedded `ListItem` subdocuments
  - Optimized for small grocery lists (items stored within lists)
  - Comprehensive validation and indexing
  - Support for categories, priorities, quantities, and notes

### Added - API Endpoints

- ✅ **Lists Management** (`/api/lists`)
  - `GET /api/lists` - Fetch all lists with pagination and search
  - `POST /api/lists` - Create new list
  - `GET /api/lists/[id]` - Fetch specific list
  - `PUT /api/lists/[id]` - Update list metadata
  - `DELETE /api/lists/[id]` - Soft delete list

- ✅ **List Items Management** (`/api/lists/[id]/items`)
  - `POST /api/lists/[id]/items` - Add item to list
  - `PUT /api/lists/[id]/items/[itemId]` - Update item
  - `DELETE /api/lists/[id]/items/[itemId]` - Delete item
  - `PUT /api/lists/[id]/items/reorder` - Reorder items

- ✅ **Background Sync** (`/api/sync`)
  - `POST /api/sync/bulk` - Primary sync endpoint
  - `GET /api/sync/changes` - Incremental sync
  - `POST /api/sync/resolve-conflict` - Conflict resolution

- ✅ **Sharing & Collaboration** (`/api/lists/[id]/share`)
  - `POST /api/lists/[id]/share` - Share list with user
  - `GET /api/lists/shared` - Get shared lists
  - `DELETE /api/lists/[id]/share/[userId]` - Remove sharing

### Added - Helper Utilities

- ✅ **Type definitions** (`src/types/list.types.ts`)
  - Complete TypeScript interfaces for all list-related data
  - Request/response types for all API endpoints
  - Sync and conflict resolution types

- ✅ **MongoDB models** (`src/models/List.ts`)
  - Mongoose schema with embedded items
  - Instance methods for item management
  - Comprehensive validation and indexing
  - Pre-save middleware for data integrity

- ✅ **Utility functions**
  - `src/lib/id-generator.ts` - Unique ID generation
  - `src/lib/list-permissions.ts` - Permission checking
  - `src/lib/conflict-detector.ts` - Conflict detection and resolution

### Added - Documentation

- ✅ **Comprehensive API documentation** (`docs/GROCERY_LISTS_API.md`)
  - Complete endpoint reference with examples
  - Data models and type definitions
  - Sync flow diagrams and best practices
  - Error handling and rate limiting
  - Testing instructions with cURL examples

### Changed - Middleware Protection

- 🔧 **Updated middleware** (`src/middleware.ts`)
  - Added `/api/lists` and `/api/sync` to protected routes
  - All grocery list endpoints now require authentication

### Technical Implementation

- 🏗️ **Architecture decisions**
  - Embedded items within lists (optimal for small grocery lists)
  - Soft delete with `isArchived` flag for data recovery
  - Conflict detection based on `updatedAt` timestamps
  - Permission-based access control for shared lists

- 🔒 **Security features**
  - JWT authentication for all endpoints
  - Permission validation for list operations
  - Input validation and sanitization
  - Owner-only operations for sensitive actions

- ⚡ **Performance optimizations**
  - MongoDB indexes for efficient queries
  - Lean queries for read operations
  - Pagination support for large datasets
  - Embedded documents to reduce queries

### Benefits

- 📱 **Offline-first support** - Mobile apps can work offline and sync when online
- 🔄 **Seamless sync** - Automatic conflict detection and resolution
- 👥 **Collaboration** - Share lists with family and friends
- 🛡️ **Data safety** - Soft delete prevents accidental data loss
- 📊 **Scalable** - Optimized for performance with proper indexing
- 🔧 **Developer-friendly** - Comprehensive documentation and type safety

---

## [Previous] - Documentation Organization

### Added - Documentation Structure

- ✅ **Organized all documentation into `docs/` folder**
  - Moved all documentation files from root to `docs/` directory
  - Created comprehensive documentation index (`docs/README.md`)
  - Improved project structure and navigation

- ✅ **Enhanced main project README**
  - Created new root `README.md` with quick start guide
  - Added clear navigation to documentation
  - Included architecture overview and API endpoints table
  - Added development workflow and deployment instructions

### Changed - Documentation Organization

- 🔧 **Moved documentation files to `docs/` folder:**
  - `README.md` → `docs/README.md` (documentation index)
  - `SETUP_CHECKLIST.md` → `docs/SETUP_CHECKLIST.md`
  - `TESTING.md` → `docs/TESTING.md`
  - `TROUBLESHOOTING.md` → `docs/TROUBLESHOOTING.md`
  - `IMPLEMENTATION_SUMMARY.md` → `docs/IMPLEMENTATION_SUMMARY.md`
  - `PROJECT_STRUCTURE.md` → `docs/PROJECT_STRUCTURE.md`
  - `EMAIL_VALIDATION.md` → `docs/EMAIL_VALIDATION.md`
  - `MIDDLEWARE_AUTH.md` → `docs/MIDDLEWARE_AUTH.md`
  - `EDGE_RUNTIME_JWT.md` → `docs/EDGE_RUNTIME_JWT.md`
  - `CHANGELOG.md` → `docs/CHANGELOG.md`

- 🔧 **Updated PROJECT_STRUCTURE.md:**
  - Reflected new docs folder organization
  - Updated file counts and documentation references
  - Added docs folder to directory tree

### Benefits

- 📁 **Better organization** - All documentation in one place
- 🧭 **Improved navigation** - Clear documentation index
- 🚀 **Faster onboarding** - Quick start guide in root README
- 📚 **Comprehensive docs** - Easy to find and maintain

---

## [Previous] - Edge Runtime JWT Fix & Middleware Authentication

### Fixed - Edge Runtime Compatibility

- 🔧 **Fixed middleware JWT verification failing with crypto error**
  - Middleware runs in Edge Runtime (doesn't support Node.js `crypto` module)
  - Added `jose` library for Edge Runtime compatibility
  - Created `src/lib/jwt-edge.ts` with Edge-compatible JWT functions
  - Tokens remain fully compatible between both libraries

- ✅ **Dual JWT library setup**
  - `jwt.ts` (jsonwebtoken) - For Node.js API routes
  - `jwt-edge.ts` (jose) - For Edge Runtime middleware
  - Both generate/verify standard JWT tokens (interchangeable)

- ✅ **Comprehensive Edge Runtime documentation** (`EDGE_RUNTIME_JWT.md`)
  - Explains why two libraries are needed
  - When to use which library
  - Token compatibility between libraries
  - Migration guide from jsonwebtoken to jose

### Added - Middleware Authentication Pattern

- ✅ **Centralized authentication with middleware**
  - Token verification happens once in middleware
  - Protected routes read `x-user-id` from header
  - No duplicate token verification in route handlers

- ✅ **Authentication helper utilities** (`src/lib/auth-helpers.ts`)
  - `getAuthenticatedUserId()` - Extract user ID from request
  - `requireAuthentication()` - Throw if not authenticated
  - Clean, reusable authentication pattern

- ✅ **Comprehensive middleware documentation** (`MIDDLEWARE_AUTH.md`)
  - Complete guide on middleware auth pattern
  - Examples for creating new protected routes
  - Performance benefits explained
  - Common mistakes to avoid

### Changed - Middleware Authentication

- 🔧 **src/middleware.ts**: Enhanced with better comments
  - Explains how middleware sets `x-user-id` header
  - Lists special cases (`/api/auth/verify`, `/api/auth/google`)
  - Clear instructions for adding new protected routes

- 🔧 **src/app/api/auth/me/route.ts**: Simplified authentication
  - Removed duplicate token verification
  - Now reads `x-user-id` from middleware
  - Uses `getAuthenticatedUserId()` helper
  - Cleaner, more maintainable code

### Performance Improvements

- ⚡ **Eliminated duplicate token verification**
  - Token verified once by middleware (not in every route)
  - Faster response times for protected endpoints
  - Reduced CPU usage

---

## [Previous] - Email Validation & Mobile OAuth Fixes

### Added
- ✅ **Strict email validation** from Google OAuth
  - Validates email is provided
  - Validates email format
  - Validates email is verified by Google
  - Security-first approach to prevent account takeover

- ✅ **Mobile native OAuth flow support**
  - React Native Google Sign-In SDK compatibility
  - No redirect URI needed for mobile apps
  - Automatic detection of mobile vs web OAuth flow

- ✅ **Enhanced error handling**
  - Specific error messages for email validation failures
  - User-friendly error responses with actionable guidance
  - Proper HTTP status codes (400, 403, 401)

- ✅ **Comprehensive documentation**
  - `EMAIL_VALIDATION.md` - Complete guide on email validation
  - `TROUBLESHOOTING.md` - Updated with email-specific errors
  - Code comments explaining validation logic

### Changed
- 🔧 **google-auth.ts**: Enhanced user info validation
  - Added email format validation
  - Added email verification check
  - Preserved specific error messages
  - Added fallback for missing name field

- 🔧 **auth/google/route.ts**: Improved error handling
  - Specific error messages for email issues
  - Appropriate HTTP status codes
  - Better user guidance in error responses

### Security Improvements
- 🔒 **Email verification required**: Only verified emails accepted
- 🔒 **Email format validation**: Prevents malformed emails
- 🔒 **Clear error messages**: Don't leak sensitive information

---

## [Initial Release] - Complete Authentication System

### Added
- ✅ Next.js 14+ with App Router
- ✅ TypeScript with strict mode
- ✅ MongoDB with Mongoose ODM
- ✅ Google OAuth authentication
- ✅ JWT token-based auth
- ✅ Separate models for public/sensitive data
- ✅ API-first architecture
- ✅ Modular Cursor rules
- ✅ Protected routes and middleware
- ✅ Beautiful responsive UI
- ✅ Complete documentation

### Features
- Three authentication endpoints:
  - `POST /api/auth/google` - Login/signup
  - `GET /api/auth/verify` - Verify JWT
  - `GET /api/auth/me` - Get current user

- Database models:
  - `User` - Public user data
  - `UserAuth` - Sensitive auth data

- Frontend:
  - Home page with auth status
  - Protected dashboard
  - Auth context provider

### Documentation
- README.md - Main documentation
- SETUP_CHECKLIST.md - Setup guide
- TESTING.md - Testing instructions
- IMPLEMENTATION_SUMMARY.md - What was built
- PROJECT_STRUCTURE.md - Directory structure
- TROUBLESHOOTING.md - Common issues

---

## Migration Notes

### If Upgrading from Initial Release

**No database changes needed** - The email validation is enforced at the API level.

**Action required:**
1. Ensure mobile app includes `'email'` in scopes:
   ```typescript
   scopes: ['email', 'profile']
   ```

2. Update mobile app error handling to handle 403 errors for email issues

3. Test with users who have unverified Google emails (if any exist)

**Breaking changes:**
- Users with unverified Google emails will no longer be able to sign in
- This is a security improvement and is intentional

**To revert to less strict validation:**
See `EMAIL_VALIDATION.md` for options (not recommended)

---

## Upcoming Features (Planned)

- [ ] Refresh token rotation
- [ ] Multiple OAuth providers (Apple, Facebook)
- [ ] Email verification for non-verified Google accounts
- [ ] Rate limiting per user
- [ ] User profile update endpoints
- [ ] Password-based auth as alternative
- [ ] Multi-factor authentication
- [ ] Admin panel

---

## Version History

| Version | Date | Description |
|---------|------|-------------|
| Latest  | 2024 | Email validation & mobile OAuth fixes |
| Initial | 2024 | Complete authentication system |

