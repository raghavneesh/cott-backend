# Setup Checklist

Follow this checklist to get your application up and running.

## ✅ Initial Setup

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages:
- Next.js 14+ with React 18
- TypeScript
- Mongoose for MongoDB
- Google APIs for OAuth
- jsonwebtoken for JWT authentication
- bcryptjs for encryption

### 2. Configure Environment Variables

**Create `.env.local` file** in the root directory:

```bash
cp .env.example .env.local
```

**Fill in the values:**

```env
# MongoDB - Local or Atlas connection string
MONGODB_URI=mongodb://localhost:27017/cott-backend

# Google OAuth - Get from Google Cloud Console
GOOGLE_CLIENT_ID=your-actual-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-actual-client-secret

# JWT - Generate a strong random string
JWT_SECRET=use-a-very-strong-random-string-here
JWT_EXPIRES_IN=7d

# App
NEXT_PUBLIC_API_URL=http://localhost:3000
NODE_ENV=development
```

**To generate a strong JWT secret:**

```bash
# On macOS/Linux
openssl rand -base64 32

# Or using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Setup Google OAuth Credentials

1. **Go to Google Cloud Console:**
   - Visit https://console.cloud.google.com/

2. **Create or select a project**

3. **Enable required APIs:**
   - Go to "APIs & Services" → "Library"
   - Search and enable "Google+ API"
   - Search and enable "Google OAuth2 API"

4. **Configure OAuth Consent Screen:**
   - Go to "APIs & Services" → "OAuth consent screen"
   - Select "External" user type
   - Fill in app name, user support email, developer email
   - Add scopes: `userinfo.email`, `userinfo.profile`
   - Add test users if needed

5. **Create OAuth 2.0 Credentials:**
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth 2.0 Client ID"
   - Application type: depends on your mobile app
     - For web: "Web application"
     - For iOS: "iOS"
     - For Android: "Android"
   - Add authorized redirect URIs:
     - For testing: `https://developers.google.com/oauthplayground`
     - For mobile: Your app's custom scheme
   - Copy Client ID and Client Secret to `.env.local`

### 4. Setup MongoDB

**Option A: Local MongoDB**

```bash
# Install MongoDB (macOS with Homebrew)
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Or run manually
mongod --config /usr/local/etc/mongod.conf
```

**Option B: MongoDB Atlas (Cloud)**

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a free cluster
4. Get connection string
5. Update MONGODB_URI in `.env.local`

### 5. Start Development Server

```bash
npm run dev
```

Open http://localhost:3000 to see your app!

## ✅ Verification Steps

### Check 1: Server Starts

- [ ] Development server starts without errors
- [ ] No environment variable errors
- [ ] MongoDB connection successful
- [ ] Port 3000 is accessible

### Check 2: Home Page Loads

- [ ] Navigate to http://localhost:3000
- [ ] Page displays without errors
- [ ] API endpoints are listed
- [ ] No console errors in browser

### Check 3: API Endpoints Respond

Test with curl:

```bash
# Should return 400 (missing code)
curl -X POST http://localhost:3000/api/auth/google \
  -H "Content-Type: application/json" \
  -d '{}'

# Should return 401 (missing token)
curl -X GET http://localhost:3000/api/auth/verify
```

Expected: Proper error responses (not 404 or 500)

### Check 4: Database Connection

Check MongoDB logs for connection:

```bash
# If using local MongoDB
tail -f /usr/local/var/log/mongodb/mongo.log

# Should see connection from your app
```

Or check MongoDB:

```bash
mongosh
use cott-backend
show collections
# Should show: users, userauths (after first login)
```

### Check 5: Google OAuth Setup

- [ ] Client ID and Secret in `.env.local`
- [ ] OAuth consent screen configured
- [ ] Redirect URIs added
- [ ] Required scopes enabled

## ✅ Testing Authentication

### Get Authorization Code

**For testing, use Google OAuth Playground:**

1. Go to https://developers.google.com/oauthplayground/
2. Settings (⚙️) → Check "Use your own OAuth credentials"
3. Enter your Client ID and Client Secret
4. Select scopes: `email` and `profile`
5. Click "Authorize APIs"
6. Exchange authorization code for tokens
7. Copy the authorization code

### Test Login

```bash
curl -X POST http://localhost:3000/api/auth/google \
  -H "Content-Type: application/json" \
  -d '{
    "code": "PASTE_YOUR_AUTHORIZATION_CODE_HERE"
  }'
```

**Expected:** Receive JWT token and user data

### Verify Database

```bash
mongosh
use cott-backend

# Check user was created
db.users.find().pretty()

# Check auth data was created
db.userauths.find().pretty()
```

## ✅ Project Structure Verification

Ensure all files exist:

```
cott-backend/
├── .cursor/rules/          ✓ Cursor IDE rules
├── src/
│   ├── app/
│   │   ├── api/auth/       ✓ Auth API routes
│   │   ├── dashboard/      ✓ Dashboard page
│   │   ├── layout.tsx      ✓ Root layout
│   │   ├── page.tsx        ✓ Home page
│   │   └── globals.css     ✓ Styles
│   ├── components/         ✓ React components
│   ├── lib/                ✓ Utility functions
│   ├── models/             ✓ Mongoose models
│   └── types/              ✓ TypeScript types
├── middleware.ts           ✓ Route protection
├── package.json            ✓ Dependencies
├── tsconfig.json           ✓ TypeScript config
├── next.config.js          ✓ Next.js config
├── .env.example            ✓ Environment template
├── .gitignore              ✓ Git ignore rules
├── README.md               ✓ Documentation
├── TESTING.md              ✓ Testing guide
└── SETUP_CHECKLIST.md      ✓ This file
```

## ✅ Common Issues & Solutions

### Issue: "Cannot connect to MongoDB"

**Solutions:**
- Ensure MongoDB is running: `brew services list`
- Check connection string in `.env.local`
- For Atlas: Check IP whitelist and credentials

### Issue: "Missing environment variable"

**Solutions:**
- Ensure `.env.local` exists (not `.env.example`)
- Check all required variables are set
- Restart development server after changes

### Issue: "Google OAuth error"

**Solutions:**
- Verify Client ID and Secret are correct
- Check OAuth consent screen is configured
- Ensure authorization code is fresh (they expire quickly)
- Verify redirect URI matches in Google Console

### Issue: "JWT verification failed"

**Solutions:**
- Ensure JWT_SECRET is the same for generation and verification
- Check token format: `Bearer <token>`
- Verify token hasn't expired

### Issue: "Port 3000 already in use"

**Solutions:**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
npm run dev -- -p 3001
```

## ✅ Next Steps

After successful setup:

1. **Test all API endpoints** - Follow TESTING.md
2. **Integrate with mobile app** - Use `/api/auth/google` endpoint
3. **Customize frontend** - Update styles and components
4. **Add features** - Build on the authentication foundation
5. **Deploy** - Follow deployment guide in README.md

## ✅ Development Workflow

**Daily development:**

```bash
# 1. Start MongoDB (if local)
brew services start mongodb-community

# 2. Start development server
npm run dev

# 3. Make changes

# 4. Test changes
npm run type-check  # Check TypeScript
npm run lint        # Check code quality
```

**Before committing:**

```bash
# Run all checks
npm run type-check && npm run lint

# Test API endpoints
# Follow TESTING.md
```

## Need Help?

- Read README.md for detailed documentation
- Read TESTING.md for testing instructions
- Check .cursor/rules/ for coding guidelines
- Review type definitions in src/types/

Happy coding! 🚀

