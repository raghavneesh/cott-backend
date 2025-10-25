# Testing Guide

This guide will help you test the authentication system.

## Prerequisites

1. **MongoDB running**
   ```bash
   # Start local MongoDB
   mongod
   ```

2. **Environment variables configured**
   - Copy `.env.example` to `.env.local`
   - Fill in all required values
   - Ensure Google OAuth credentials are valid

3. **Development server running**
   ```bash
   npm run dev
   ```

## Testing Flow

### Step 1: Get Google Authorization Code

You need to obtain a Google authorization code from your mobile app. For testing purposes, you can simulate this:

#### Option A: Using Google OAuth Playground

1. Go to https://developers.google.com/oauthplayground/
2. Click on the gear icon (Settings)
3. Check "Use your own OAuth credentials"
4. Enter your Client ID and Client Secret
5. In Step 1, select "Google OAuth2 API v2" → "userinfo.email" and "userinfo.profile"
6. Click "Authorize APIs"
7. Sign in with Google
8. In Step 2, click "Exchange authorization code for tokens"
9. **Copy the authorization code** (it will look like `4/0AX4XfWh...`)

#### Option B: From Mobile App

Your mobile app should implement Google Sign-In and obtain the authorization code.

### Step 2: Test Login Endpoint

Send the authorization code to the backend:

```bash
curl -X POST http://localhost:3000/api/auth/google \
  -H "Content-Type: application/json" \
  -d '{
    "code": "YOUR_AUTHORIZATION_CODE_HERE"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "6501234567890abcdef12345",
    "email": "user@example.com",
    "name": "John Doe",
    "picture": "https://lh3.googleusercontent.com/...",
    "createdAt": "2023-10-20T10:30:00.000Z",
    "updatedAt": "2023-10-20T10:30:00.000Z"
  }
}
```

**Save the JWT token** for the next steps!

### Step 3: Test Token Verification

Verify the JWT token you received:

```bash
curl -X GET http://localhost:3000/api/auth/verify \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "success": true,
  "user": {
    "_id": "6501234567890abcdef12345",
    "email": "user@example.com",
    "name": "John Doe",
    "picture": "https://lh3.googleusercontent.com/...",
    "createdAt": "2023-10-20T10:30:00.000Z",
    "updatedAt": "2023-10-20T10:30:00.000Z"
  }
}
```

### Step 4: Test Current User Endpoint

Get current user information:

```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "_id": "6501234567890abcdef12345",
    "email": "user@example.com",
    "name": "John Doe",
    "picture": "https://lh3.googleusercontent.com/...",
    "createdAt": "2023-10-20T10:30:00.000Z",
    "updatedAt": "2023-10-20T10:30:00.000Z"
  }
}
```

### Step 5: Test Frontend

1. Open http://localhost:3000 in your browser
2. You should see the home page with API information
3. If you have a valid token in localStorage, you'll see your user info
4. Click "Go to Dashboard" to view the protected page
5. Test the logout functionality

## Testing with Postman

### Setup

1. Create a new Postman collection called "Cott Backend Auth"
2. Add an environment variable `token` to store the JWT token

### Test Requests

#### 1. Login with Google

- **Method:** POST
- **URL:** `http://localhost:3000/api/auth/google`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "code": "your-google-authorization-code"
  }
  ```
- **Tests (optional):**
  ```javascript
  // Save token to environment
  if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.environment.set("token", response.token);
  }
  ```

#### 2. Verify Token

- **Method:** GET
- **URL:** `http://localhost:3000/api/auth/verify`
- **Headers:** `Authorization: Bearer {{token}}`

#### 3. Get Current User

- **Method:** GET
- **URL:** `http://localhost:3000/api/auth/me`
- **Headers:** `Authorization: Bearer {{token}}`

## Verifying Database

Check that data was saved correctly in MongoDB:

```bash
# Connect to MongoDB
mongosh

# Switch to your database
use cott-backend

# Check users
db.users.find().pretty()

# Check user auth records (sensitive data)
db.userauths.find().pretty()
```

**Verify:**
- User document contains: email, name, picture (public data)
- UserAuth document contains: userId, googleId, provider (sensitive data)
- NO googleId in User document
- NO user profile data in UserAuth document

## Common Issues

### Authorization Code Already Used

**Error:** `Failed to authenticate with Google`

**Solution:** Authorization codes can only be used once. Get a fresh code.

### Invalid Token

**Error:** `Unauthorized`

**Solution:**
- Check token format: `Bearer <token>`
- Verify token hasn't expired
- Ensure JWT_SECRET matches the one used to generate token

### MongoDB Connection Error

**Error:** `Please define MONGODB_URI environment variable`

**Solution:**
- Ensure `.env.local` file exists
- Check MONGODB_URI is set correctly
- Verify MongoDB is running

### Google OAuth Error

**Error:** `Google OAuth credentials are not configured`

**Solution:**
- Verify GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in `.env.local`
- Check credentials are correct in Google Cloud Console

## Mobile App Integration

Your mobile app should:

1. **Implement Google Sign-In:**
   - Use Google Sign-In SDK for your platform (iOS/Android/React Native)
   - Request `email` and `profile` scopes
   - Obtain authorization code (not just ID token)

2. **Send code to backend:**
   ```javascript
   const response = await fetch('https://your-backend.com/api/auth/google', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
     },
     body: JSON.stringify({ code: authorizationCode }),
   });
   
   const data = await response.json();
   
   if (data.success) {
     // Save token locally
     await AsyncStorage.setItem('token', data.token);
     // Save user data
     await AsyncStorage.setItem('user', JSON.stringify(data.user));
   }
   ```

3. **Include token in subsequent requests:**
   ```javascript
   const token = await AsyncStorage.getItem('token');
   
   const response = await fetch('https://your-backend.com/api/auth/me', {
     headers: {
       'Authorization': `Bearer ${token}`,
     },
   });
   ```

## Success Criteria

✅ Authorization code successfully exchanged for user info  
✅ User created in database (first login)  
✅ User retrieved from database (subsequent logins)  
✅ JWT token generated and returned  
✅ Token verification works  
✅ Protected endpoints require valid token  
✅ User data returned does not include sensitive fields  
✅ Frontend displays user information correctly  
✅ Logout clears token from localStorage  

## Next Steps

After successful testing:

1. Integrate with your mobile app
2. Test with multiple user accounts
3. Test token expiration and refresh
4. Add additional protected endpoints
5. Implement user profile updates
6. Add error tracking and monitoring
7. Prepare for production deployment

