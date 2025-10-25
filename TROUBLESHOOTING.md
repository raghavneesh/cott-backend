# Troubleshooting Guide

Common issues and their solutions.

## Error: `redirect_uri_mismatch`

### The Problem

```
Error exchanging Google authorization code: GaxiosError: redirect_uri_mismatch
```

This error can occur in two scenarios:

#### Scenario 1: React Native Mobile App (Most Common)

If you're using **@react-native-google-signin/google-signin** (native mobile flow), you're getting this error because the backend is trying to use a redirect URI when it shouldn't.

**Solution:** The backend has been updated to handle mobile native flow automatically. Just ensure:

1. **Don't send redirectUri from mobile app:**
   ```typescript
   // ✅ Correct
   body: JSON.stringify({ code: serverAuthCode })
   
   // ❌ Wrong
   body: JSON.stringify({ code: serverAuthCode, redirectUri: "something" })
   ```

2. **Don't set GOOGLE_REDIRECT_URI in backend .env.local**
   ```bash
   # ❌ Remove this line if using mobile app
   # GOOGLE_REDIRECT_URI=...
   ```

3. **Use Web Client ID in backend** (not Android/iOS Client ID)

**See REACT_NATIVE_SETUP.md for complete mobile integration guide.**

#### Scenario 2: Web OAuth Flow / Testing with OAuth Playground

This error occurs when the **redirect URI used to exchange the authorization code doesn't match** the redirect URI that was used to obtain the code.

### Why It Happens

Google OAuth requires that the redirect URI be **exactly the same** in both steps:

1. **Step 1:** Mobile app/client requests authorization code → uses `redirectUri = "X"`
2. **Step 2:** Backend exchanges code for user info → must use `redirectUri = "X"` (SAME!)

If they don't match, Google returns `redirect_uri_mismatch`.

### Solution Options

#### Option 1: Pass redirectUri from Mobile App (Recommended)

**Update your mobile app to send the redirectUri:**

```json
{
  "code": "authorization_code_here",
  "redirectUri": "com.yourapp:/oauth"
}
```

**API will automatically use it:**
```typescript
// Already implemented in the code
googleUserInfo = await exchangeCodeForUserInfo(body.code, body.redirectUri);
```

#### Option 2: Set Environment Variable

Add to your `.env.local`:

```bash
GOOGLE_REDIRECT_URI=postmessage
```

Common values:
- `postmessage` - For web/testing with Google OAuth Playground
- `com.yourapp:/oauth` - For mobile apps
- `http://localhost:3000/auth/callback` - For local web testing
- Your production URL

#### Option 3: Google OAuth Playground Testing

If using OAuth Playground for testing:

1. Go to https://developers.google.com/oauthplayground/
2. Click Settings (⚙️)
3. **Check "Use your own OAuth credentials"**
4. Enter your Client ID and Client Secret
5. **IMPORTANT:** The redirect URI is automatically `https://developers.google.com/oauthplayground`
6. In your request to the API, send:

```json
{
  "code": "your_code_here",
  "redirectUri": "https://developers.google.com/oauthplayground"
}
```

OR add to `.env.local`:
```bash
GOOGLE_REDIRECT_URI=https://developers.google.com/oauthplayground
```

### Step-by-Step Fix

#### For Testing with OAuth Playground:

1. **Add to `.env.local`:**
   ```bash
   GOOGLE_REDIRECT_URI=https://developers.google.com/oauthplayground
   ```

2. **Restart your dev server:**
   ```bash
   npm run dev
   ```

3. **Get authorization code from OAuth Playground**

4. **Test with curl:**
   ```bash
   curl -X POST http://localhost:3000/api/auth/google \
     -H "Content-Type: application/json" \
     -d '{"code":"YOUR_CODE_HERE"}'
   ```

#### For Mobile App Integration:

**Mobile app code (React Native example):**

```javascript
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Configure Google Sign In
GoogleSignin.configure({
  webClientId: 'YOUR_WEB_CLIENT_ID',
  offlineAccess: true,
});

// Sign in and get authorization code
const signIn = async () => {
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    
    // Get the authorization code
    const tokens = await GoogleSignin.getTokens();
    const authCode = tokens.serverAuthCode;
    
    // Send to backend - IMPORTANT: Include redirectUri!
    const response = await fetch('https://your-api.com/api/auth/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code: authCode,
        redirectUri: 'com.yourapp:/oauth', // Must match your Google Console config
      }),
    });
    
    const data = await response.json();
    // Handle response...
  } catch (error) {
    console.error(error);
  }
};
```

### Verify Google Cloud Console Configuration

1. Go to https://console.cloud.google.com/
2. Select your project
3. Navigate to **APIs & Services** → **Credentials**
4. Click on your OAuth 2.0 Client ID
5. Check **Authorized redirect URIs**
6. Ensure the redirect URI you're using is listed there

**Common redirect URIs to add:**
- `https://developers.google.com/oauthplayground` (for testing)
- `postmessage` (for web apps)
- `com.yourapp:/oauth` (for mobile - replace with your app's scheme)
- `http://localhost:3000/auth/callback` (for local testing)

### Quick Test

After fixing, test with:

```bash
# 1. Get a fresh authorization code from OAuth Playground

# 2. Test the endpoint
curl -X POST http://localhost:3000/api/auth/google \
  -H "Content-Type: application/json" \
  -d '{
    "code": "FRESH_CODE_HERE",
    "redirectUri": "https://developers.google.com/oauthplayground"
  }'
```

**Expected response:**
```json
{
  "success": true,
  "token": "jwt_token_here",
  "user": {
    "_id": "...",
    "email": "user@example.com",
    "name": "User Name",
    ...
  }
}
```

---

## Error: MongoDB Connection Failed

### Problem
```
Error: Please define MONGODB_URI environment variable
```

### Solution
1. Ensure `.env.local` exists
2. Add `MONGODB_URI=mongodb://localhost:27017/cott-backend`
3. Ensure MongoDB is running: `brew services start mongodb-community`
4. Restart dev server

---

## Error: JWT_SECRET not defined

### Problem
```
JWT_SECRET environment variable is not defined
```

### Solution
1. Add to `.env.local`:
   ```bash
   JWT_SECRET=your-very-strong-random-secret-here
   ```
2. Generate a strong secret:
   ```bash
   openssl rand -base64 32
   ```

---

## Error: Authorization code has already been used

### Problem
Authorization codes can only be used once.

### Solution
Get a fresh authorization code from:
- Google OAuth Playground
- Your mobile app
- Never reuse codes

---

## Error: Token expired

### Problem
```
{ "success": false, "error": "Unauthorized" }
```

### Solution
1. Check `JWT_EXPIRES_IN` in `.env.local` (default: 7d)
2. Get a new token by logging in again
3. Tokens expire for security - this is expected behavior

---

---

## Error: Email Not Provided / Not Verified

### Problem
```
Email permission required. Please allow access to your email.
```
or
```
Email must be verified by Google. Please verify your email and try again.
```

### Causes

**Email Not Provided:**
- User denied email permission during Google Sign-In
- Email scope not requested in app configuration
- Google account doesn't have an email (rare)

**Email Not Verified:**
- User hasn't verified their email with Google
- Email was recently added to Google account but not yet verified
- New Google account with pending verification

### Solutions

#### For Email Not Provided:

**1. Check Mobile App Configuration:**
```typescript
GoogleSignin.configure({
  webClientId: GOOGLE_WEB_CLIENT_ID,
  offlineAccess: true,
  scopes: ['email', 'profile'], // ✅ Must include 'email'
});
```

**2. Verify Google Cloud Console:**
- Go to OAuth consent screen
- Ensure `.../auth/userinfo.email` scope is included
- Save and redeploy if changes made

**3. Re-authenticate:**
- User must sign out and sign in again
- Grant email permission when prompted

#### For Email Not Verified:

**1. User must verify email with Google:**
- Go to https://myaccount.google.com/email
- Verify the email address
- Try signing in again

**2. Check Validation Settings:**

If you want to allow unverified emails (NOT RECOMMENDED for security):

See `EMAIL_VALIDATION.md` for detailed options and security implications.

---

## Need More Help?

1. Check the full error stack trace in your terminal
2. Verify all environment variables in `.env.local`
3. Ensure MongoDB is running
4. Check Google Cloud Console configuration
5. Review TESTING.md for proper testing procedures
6. Check README.md for setup instructions
7. See EMAIL_VALIDATION.md for email-specific issues

## Common Mistakes Checklist

✅ `.env.local` file exists (not `.env.example`)  
✅ All required environment variables are set  
✅ MongoDB is running  
✅ Google OAuth credentials are correct  
✅ Redirect URI matches between steps  
✅ Authorization code is fresh (not reused)  
✅ Dev server restarted after changing `.env.local`  
✅ Redirect URI is added in Google Cloud Console  

