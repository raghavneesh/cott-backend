# Project Structure

Complete directory tree of the Cott Backend application.

```
cott-backend/
│
├── 📁 docs/                                 # All documentation
│   ├── README.md                            # Documentation index
│   ├── SETUP_CHECKLIST.md                   # Setup instructions
│   ├── TESTING.md                           # Testing guide
│   ├── TROUBLESHOOTING.md                   # Common issues and solutions
│   ├── IMPLEMENTATION_SUMMARY.md             # What was built
│   ├── PROJECT_STRUCTURE.md                 # This file
│   ├── EMAIL_VALIDATION.md                  # Email validation guide
│   ├── MIDDLEWARE_AUTH.md                   # Middleware authentication guide
│   ├── EDGE_RUNTIME_JWT.md                  # Edge Runtime JWT guide
│   ├── CHANGELOG.md                         # Version history
│   ├── BACKEND_API_SPECIFICATION.md         # API specification
│   └── BACKGROUND_SYNC_IMPLEMENTATION.md   # Background sync guide
│
├── 📁 .cursor/                              # Cursor IDE rules directory
│   └── 📁 rules/                        # Modular best practice rules
│       ├── api.mdc                      # API design principles
│       ├── authentication.mdc           # Auth security practices
│       ├── database.mdc                 # MongoDB/Mongoose patterns
│       ├── general.mdc                  # General coding standards
│       ├── nextjs.mdc                   # Next.js App Router patterns
│       └── typescript.mdc               # TypeScript best practices
│
├── 📁 src/                              # Source code directory
│   │
│   ├── 📁 app/                          # Next.js App Router
│   │   │
│   │   ├── 📁 api/                      # API routes
│   │   │   └── 📁 auth/                 # Authentication endpoints
│   │   │       ├── 📁 google/
│   │   │       │   └── route.ts         # POST: Exchange Google code for JWT
│   │   │       ├── 📁 me/
│   │   │       │   └── route.ts         # GET: Current user info (protected)
│   │   │       └── 📁 verify/
│   │   │           └── route.ts         # GET: Verify JWT token
│   │   │
│   │   ├── 📁 dashboard/                # Dashboard page (protected)
│   │   │   └── page.tsx                 # User profile dashboard
│   │   │
│   │   ├── globals.css                  # Global styles
│   │   ├── layout.tsx                   # Root layout with AuthProvider
│   │   └── page.tsx                     # Home page
│   │
│   ├── 📁 components/                   # React components
│   │   └── AuthProvider.tsx             # Auth context provider
│   │
│   ├── 📁 lib/                          # Utility libraries
│   │   ├── env-validation.ts            # Environment variable validation
│   │   ├── google-auth.ts               # Google OAuth utilities
│   │   ├── jwt.ts                       # JWT token generation/verification
│   │   └── mongodb.ts                   # MongoDB connection with pooling
│   │
│   ├── 📁 models/                       # Mongoose models
│   │   ├── User.ts                      # Public user data model
│   │   └── UserAuth.ts                  # Sensitive auth data model
│   │
│   ├── 📁 types/                        # TypeScript type definitions
│   │   ├── api.types.ts                 # Generic API response types
│   │   ├── auth.types.ts                # Authentication types
│   │   └── user.types.ts                # User model types
│   │
│   └── middleware.ts                    # Next.js middleware for route protection
│
├── 📄 .env.example                      # Environment variables template
├── 📄 .eslintrc.json                    # ESLint configuration
├── 📄 .gitignore                        # Git ignore rules
├── 📄 next.config.js                    # Next.js configuration
├── 📄 package.json                      # Dependencies and scripts
├── 📄 README.md                         # Project overview (points to docs/)
└── 📄 tsconfig.json                     # TypeScript configuration
```

## Key Directories

### `.cursor/rules/`
Contains modular cursor rules for maintaining code quality and consistency.
Each `.mdc` file focuses on a specific aspect of development.

### `src/app/`
Next.js App Router structure with pages and API routes.
- `api/` - Backend API endpoints
- `dashboard/` - Protected frontend pages
- Root files - Layout, home page, styles

### `src/components/`
Reusable React components. Currently contains the AuthProvider
for managing authentication state across the application.

### `src/lib/`
Utility libraries and helper functions:
- Database connection management
- Authentication utilities (Google OAuth, JWT)
- Environment validation

### `src/models/`
MongoDB/Mongoose data models:
- `User` - Public user information (safe to expose)
- `UserAuth` - Sensitive authentication data (never exposed)

### `src/types/`
TypeScript type definitions for type safety across the application.

## Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | Dependencies and scripts |
| `tsconfig.json` | TypeScript strict configuration |
| `next.config.js` | Next.js and API configuration |
| `.eslintrc.json` | Code linting rules |
| `.env.example` | Environment variables template |
| `.gitignore` | Git exclusion rules |

## Documentation Files

All documentation is now organized in the `docs/` folder:

| File | Description |
|------|-------------|
| `docs/README.md` | Documentation index and navigation |
| `docs/SETUP_CHECKLIST.md` | Step-by-step setup guide |
| `docs/TESTING.md` | Testing instructions and examples |
| `docs/IMPLEMENTATION_SUMMARY.md` | What was built and why |
| `docs/PROJECT_STRUCTURE.md` | This file - directory structure |
| `docs/EMAIL_VALIDATION.md` | Email validation guide |
| `docs/MIDDLEWARE_AUTH.md` | Middleware authentication guide |
| `docs/EDGE_RUNTIME_JWT.md` | Edge Runtime JWT guide |
| `docs/CHANGELOG.md` | Version history and changes |
| `docs/TROUBLESHOOTING.md` | Common issues and solutions |

## File Counts

- **Total Files:** 30+
- **TypeScript Files:** 18
- **Configuration Files:** 5
- **Documentation Files:** 12 (in docs/ folder)
- **Cursor Rules:** 6

## Key Features by Directory

### Authentication Flow
```
Mobile App
    ↓
POST /api/auth/google (src/app/api/auth/google/route.ts)
    ↓
Google OAuth (src/lib/google-auth.ts)
    ↓
Database (src/models/User.ts, src/models/UserAuth.ts)
    ↓
JWT Generation (src/lib/jwt.ts)
    ↓
Return Token & User
```

### Protected Route Flow
```
Browser Request
    ↓
Middleware (src/middleware.ts)
    ↓
JWT Verification (src/lib/jwt.ts)
    ↓
Database Lookup (src/models/User.ts)
    ↓
Allow/Deny Access
```

### Frontend State Management
```
App Initialization
    ↓
AuthProvider (src/components/AuthProvider.tsx)
    ↓
Load Token from localStorage
    ↓
Verify with API (src/app/api/auth/verify/route.ts)
    ↓
Provide Context to Components
```

## Development Workflow

1. **API Development:** Create routes in `src/app/api/`
2. **Database:** Add models in `src/models/`
3. **Types:** Define interfaces in `src/types/`
4. **Utilities:** Add helpers in `src/lib/`
5. **Frontend:** Build pages in `src/app/`
6. **Components:** Create reusables in `src/components/`

## Adding New Features

### Adding a New API Endpoint
1. Create route file in `src/app/api/[feature]/route.ts`
2. Add types in `src/types/[feature].types.ts`
3. Add utility functions if needed in `src/lib/`
4. Document in README.md

### Adding a New Page
1. Create page in `src/app/[pagename]/page.tsx`
2. Add to protected routes in `src/middleware.ts` if needed
3. Create components in `src/components/` if needed
4. Update navigation as needed

### Adding a New Database Model
1. Create model in `src/models/[ModelName].ts`
2. Add types in `src/types/[model].types.ts`
3. Add to database rule documentation if needed

## Code Organization Principles

✅ **Separation of Concerns**
- Models separate from routes
- Utilities separate from components
- Types centralized

✅ **Security by Design**
- Public data in User model
- Sensitive data in UserAuth model
- Never expose UserAuth via API

✅ **Type Safety**
- All functions have explicit types
- Interfaces for all data structures
- Type guards for runtime checks

✅ **Documentation**
- Every file has a header comment
- Complex functions documented
- README files for guidance

✅ **Modularity**
- Small, focused files
- Reusable utilities
- Clear dependencies

## Navigation Guide

**Want to understand authentication?**
→ Start with `src/app/api/auth/google/route.ts`

**Want to modify database schema?**
→ Edit `src/models/User.ts` or `src/models/UserAuth.ts`

**Want to change frontend?**
→ Edit `src/app/page.tsx` or `src/app/dashboard/page.tsx`

**Want to add middleware logic?**
→ Modify `src/middleware.ts`

**Want to understand types?**
→ Review `src/types/*.ts` files

**Need setup help?**
→ Read `docs/SETUP_CHECKLIST.md`

**Need to test?**
→ Follow `docs/TESTING.md`

**Need documentation?**
→ Start with `docs/README.md`

## Maintenance

### Regular Updates
- Keep dependencies updated: `npm update`
- Review and update Cursor rules as needed
- Update documentation when adding features
- Maintain type safety with TypeScript strict mode

### Before Production
- Review all TODO comments
- Add comprehensive tests
- Set up error monitoring
- Configure production environment
- Review security settings

Happy coding! 🚀

