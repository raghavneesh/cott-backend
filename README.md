# Cott Backend

A TypeScript-first Next.js application with Google OAuth authentication designed for mobile app integration. Built with App Router, MongoDB, and JWT tokens.

## Features

- ✅ Next.js 14+ with App Router
- ✅ TypeScript with strict mode
- ✅ MongoDB with Mongoose ODM
- ✅ Google OAuth authentication (authorization code exchange)
- ✅ JWT token-based authentication
- ✅ Separate models for public and sensitive data
- ✅ API-first architecture
- ✅ Modular Cursor rules for best practices
- ✅ Protected routes and middleware
- ✅ Beautiful, responsive UI

## Architecture

### Authentication Flow

1. Mobile app obtains Google authorization code from Google OAuth
2. Mobile app sends code to backend via POST `/api/auth/google`
3. Backend exchanges code with Google to get user information
4. Backend checks if user exists in database (by Google ID)
5. If new user, creates User and UserAuth records
6. Backend generates JWT token with user ID
7. Backend returns JWT token and user data to mobile app
8. Mobile app stores token and includes it in subsequent requests

### Data Model

**User Model** (Public data - safe to expose via API)
- email
- name
- picture
- timestamps

**UserAuth Model** (Sensitive data - never exposed via API)
- userId (reference to User)
- googleId
- refreshToken (optional, encrypted)
- provider (enum: 'google')
- timestamps

This separation ensures sensitive OAuth data is never accidentally exposed.

## Setup

### Prerequisites

- Node.js 18+ 
- MongoDB running locally or cloud instance
- Google Cloud Console project with OAuth 2.0 credentials

### Installation

1. **Install dependencies:**

```bash
npm install
```

2. **Configure environment variables:**

Create a `.env.local` file in the root directory:

```bash
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/cott-backend

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# App Configuration
NEXT_PUBLIC_API_URL=http://localhost:3000
NODE_ENV=development
```

3. **Setup Google OAuth:**

   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable Google+ API
   - Go to Credentials → Create Credentials → OAuth 2.0 Client ID
   - Configure OAuth consent screen
   - Add authorized redirect URIs for your mobile app
   - Copy Client ID and Client Secret to `.env.local`

4. **Start MongoDB:**

```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas (cloud)
```

5. **Run development server:**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Endpoints

### Authentication

#### POST `/api/auth/google`

Exchange Google authorization code for JWT token and user data.

**Request:**
```json
{
  "code": "google-authorization-code"
}
```

**Response (Success):**
```json
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "_id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "picture": "https://...",
    "createdAt": "2023-...",
    "updatedAt": "2023-..."
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error message"
}
```

#### GET `/api/auth/verify`

Verify JWT token and get user information.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response (Success):**
```json
{
  "success": true,
  "user": {
    "_id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "picture": "https://...",
    "createdAt": "2023-...",
    "updatedAt": "2023-..."
  }
}
```

#### GET `/api/auth/me`

Get current authenticated user's information.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "_id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "picture": "https://...",
    "createdAt": "2023-...",
    "updatedAt": "2023-..."
  }
}
```

## Testing

### Testing with cURL

1. **Obtain Google authorization code from mobile app**

2. **Login with Google:**

```bash
curl -X POST http://localhost:3000/api/auth/google \
  -H "Content-Type: application/json" \
  -d '{"code":"your-google-authorization-code"}'
```

3. **Verify token:**

```bash
curl -X GET http://localhost:3000/api/auth/verify \
  -H "Authorization: Bearer your-jwt-token"
```

4. **Get current user:**

```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer your-jwt-token"
```

### Testing with Postman

1. Import the endpoints into Postman
2. Create environment variables for `baseUrl` and `token`
3. Test each endpoint sequentially
4. Save token from login response for subsequent requests

## Project Structure

```
cott-backend/
├── .cursor/
│   └── rules/              # Cursor IDE rules for code quality
│       ├── general.mdc
│       ├── typescript.mdc
│       ├── nextjs.mdc
│       ├── api.mdc
│       ├── database.mdc
│       └── authentication.mdc
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── auth/       # Authentication API routes
│   │   │       ├── google/route.ts
│   │   │       ├── verify/route.ts
│   │   │       └── me/route.ts
│   │   ├── dashboard/      # Protected dashboard page
│   │   │   └── page.tsx
│   │   ├── layout.tsx      # Root layout
│   │   ├── page.tsx        # Home page
│   │   └── globals.css     # Global styles
│   ├── components/
│   │   └── AuthProvider.tsx # Auth context provider
│   ├── lib/
│   │   ├── mongodb.ts      # Database connection
│   │   ├── jwt.ts          # JWT utilities
│   │   └── google-auth.ts  # Google OAuth utilities
│   ├── models/
│   │   ├── User.ts         # Public user model
│   │   └── UserAuth.ts     # Sensitive auth model
│   └── types/
│       ├── user.types.ts   # User type definitions
│       ├── auth.types.ts   # Auth type definitions
│       └── api.types.ts    # API type definitions
├── middleware.ts           # Route protection middleware
├── package.json
├── tsconfig.json
├── next.config.js
└── README.md
```

## Development Guidelines

The project includes modular Cursor rules in `.cursor/rules/` that enforce:

- **General**: Clean code, small files, comprehensive comments
- **TypeScript**: Type safety, explicit types, strict mode
- **Next.js**: App Router patterns, server vs client components
- **API**: REST principles, consistent responses, security
- **Database**: Mongoose patterns, data validation, query optimization
- **Authentication**: OAuth security, JWT best practices, data separation

## Security Best Practices

1. **Never commit secrets** - Use environment variables
2. **Separate sensitive data** - UserAuth model keeps secrets isolated
3. **Validate inputs** - All API inputs are validated
4. **Use HTTPS in production** - Secure token transmission
5. **Strong JWT secrets** - Use cryptographically secure random strings
6. **Token expiration** - Tokens expire after configured time
7. **CORS configuration** - Configure allowed origins in production

## Production Deployment

1. Set up production MongoDB instance (MongoDB Atlas recommended)
2. Configure production environment variables
3. Update CORS settings in `next.config.js`
4. Set strong, random JWT_SECRET
5. Configure Google OAuth production redirect URIs
6. Deploy to Vercel, AWS, or your preferred platform

```bash
npm run build
npm start
```

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check MONGODB_URI in `.env.local`
- Verify network connectivity

### Google OAuth Error
- Verify GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET
- Check redirect URI configuration in Google Cloud Console
- Ensure authorization code is fresh (they expire quickly)

### JWT Token Error
- Check JWT_SECRET is set
- Verify token hasn't expired
- Ensure Bearer format in Authorization header

## License

MIT

## Support

For issues and questions, please create an issue in the repository.

