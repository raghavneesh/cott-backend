# Cott Backend

A TypeScript-first Next.js application with Google OAuth authentication designed for mobile app integration.

## 🚀 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Setup environment:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your actual values
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open:** http://localhost:3000

## 📚 Documentation

All documentation is organized in the [`docs/`](./docs/) folder:

### Getting Started
- **[Setup Checklist](./docs/SETUP_CHECKLIST.md)** - Step-by-step setup guide
- **[Testing Guide](./docs/TESTING.md)** - How to test all endpoints
- **[Troubleshooting](./docs/TROUBLESHOOTING.md)** - Common issues and solutions

### Architecture & Development
- **[Project Structure](./docs/PROJECT_STRUCTURE.md)** - Directory tree and navigation
- **[Implementation Summary](./docs/IMPLEMENTATION_SUMMARY.md)** - What was built and why
- **[Middleware Authentication](./docs/MIDDLEWARE_AUTH.md)** - How middleware auth works
- **[Edge Runtime JWT](./docs/EDGE_RUNTIME_JWT.md)** - JWT handling in Edge Runtime

### Features
- **[Email Validation](./docs/EMAIL_VALIDATION.md)** - Google OAuth email validation
- **[Changelog](./docs/CHANGELOG.md)** - Version history and changes

## 🏗️ Architecture

- **Next.js 14+** with App Router
- **TypeScript** with strict mode
- **MongoDB** with Mongoose ODM
- **Google OAuth** authentication (authorization code exchange)
- **JWT tokens** for stateless authentication
- **Edge Runtime** middleware for route protection
- **Separate models** for public and sensitive data

## 🔐 Authentication Flow

```
Mobile App → Google OAuth → Authorization Code → Backend → JWT Token
```

1. Mobile app obtains Google authorization code
2. Sends code to `POST /api/auth/google`
3. Backend exchanges code for user info
4. Creates/retrieves user in database
5. Returns JWT token and user data

## 📡 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/google` | POST | Exchange Google code for JWT |
| `/api/auth/verify` | GET | Verify JWT token |
| `/api/auth/me` | GET | Get current user (protected) |

### API Documentation

Interactive API documentation is available via Swagger UI:

- **Swagger UI**: http://localhost:3000/api-docs
- **OpenAPI JSON**: http://localhost:3000/api/docs

The Swagger documentation includes:
- All authentication endpoints (Google OAuth, Retailer registration/login)
- List management endpoints (CRUD operations)
- Retailer-specific endpoints
- Request/response schemas
- Authentication requirements
- Example requests and responses

## 🛠️ Development

```bash
# Development
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Build
npm run build
```

## 📦 Key Dependencies

- **next** - React framework
- **mongoose** - MongoDB ODM
- **googleapis** - Google OAuth
- **jsonwebtoken** - JWT for Node.js runtime
- **jose** - JWT for Edge Runtime
- **typescript** - Type safety

## 🔧 Environment Variables

See [`.env.example`](./.env.example) for required variables:

- `MONGODB_URI` - MongoDB connection string
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `JWT_SECRET` - JWT signing secret
- `JWT_EXPIRES_IN` - Token expiration time

## 📁 Project Structure

```
cott-backend/
├── docs/                    # All documentation
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/auth/        # Authentication endpoints
│   │   ├── dashboard/       # Protected pages
│   │   └── page.tsx         # Home page
│   ├── components/          # React components
│   ├── lib/                 # Utility functions
│   ├── models/              # Mongoose models
│   ├── types/               # TypeScript types
│   └── middleware.ts        # Route protection
├── .cursor/rules/           # Cursor IDE rules
└── package.json
```

## 🚀 Production Deployment

1. Set up production MongoDB (MongoDB Atlas recommended)
2. Configure production environment variables
3. Update CORS settings in `next.config.js`
4. Deploy to Vercel, AWS, or your preferred platform

## 📄 License

MIT

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues and questions:
1. Check the [Troubleshooting Guide](./docs/TROUBLESHOOTING.md)
2. Review the [Testing Guide](./docs/TESTING.md)
3. Create an issue in the repository

---

**Ready to build?** Start with the [Setup Checklist](./docs/SETUP_CHECKLIST.md) 🚀
