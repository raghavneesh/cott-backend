# Email Validation in Google OAuth

This document explains how the backend handles email validation from Google OAuth and what to do when email is not provided or invalid.

## Why Email Validation Matters

Email is **critical** for our authentication system because:
1. It uniquely identifies users
2. It's used for account recovery
3. It's stored in our User model as a required field
4. Unverified emails can be changed by attackers

## Validation Rules

The backend enforces these rules when receiving Google user data:

### 1. Email Must Be Provided ✅
```typescript
if (!data.email) {
  throw new Error('Email not provided by Google');
}
```

**Why it fails:**
- User denied email permission during Google Sign-In
- Email scope not requested by the app
- Google account doesn't have an email (rare)

### 2. Email Must Be Valid Format ✅
```typescript
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(data.email)) {
  throw new Error('Invalid email format');
}
```

**Why it fails:**
- Malformed email from Google (very rare)
- Data corruption during transmission

### 3. Email Must Be Verified by Google ✅
```typescript
if (!data.verified_email) {
  throw new Error('Email not verified by Google');
}
```

**Why it fails:**
- User hasn't verified their email with Google
- Email was recently added but not yet verified
- Account is new and verification pending

**Security Note:** Unverified emails can be changed without validation, which could allow account takeover.

## Error Responses

### Email Not Provided

**Response:**
```json
{
  "success": false,
  "error": "Email permission required. Please allow access to your email."
}
```

**Status Code:** `403 Forbidden`

**Cause:** User denied email permission or email scope not requested

**User Action:** Re-authenticate and grant email permission

### Email Not Verified

**Response:**
```json
{
  "success": false,
  "error": "Email must be verified by Google. Please verify your email and try again."
}
```

**Status Code:** `403 Forbidden`

**Cause:** Google account email is not verified

**User Action:** 
1. Go to Google Account settings
2. Verify email address
3. Try signing in again

### Invalid Email Format

**Response:**
```json
{
  "success": false,
  "error": "Invalid email received from Google. Please contact support."
}
```

**Status Code:** `400 Bad Request`

**Cause:** Malformed email data (very rare)

**User Action:** Contact support with error details

## Mobile App Configuration

To ensure email is always requested and received:

### React Native Google Sign-In

```typescript
import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: GOOGLE_WEB_CLIENT_ID,
  offlineAccess: true,
  // ✅ CRITICAL: Explicitly request email scope
  scopes: ['email', 'profile'], // Must include 'email'
});
```

**Important:** The `scopes` array **must include** `'email'` to ensure the email is returned.

### Check Scopes During Sign-In

```typescript
const signIn = async () => {
  try {
    // Request specific scopes
    const userInfo = await GoogleSignin.signIn();
    
    // Verify email was received
    if (!userInfo.data?.user.email) {
      throw new Error('Email not provided. Please grant email permission.');
    }
    
    // Proceed with backend authentication
    const serverAuthCode = userInfo.data?.serverAuthCode;
    // ... send to backend
  } catch (error) {
    // Handle error
  }
};
```

## Google Cloud Console Setup

Ensure your OAuth consent screen requests email:

1. Go to Google Cloud Console → Your Project
2. Navigate to **APIs & Services** → **OAuth consent screen**
3. In **Scopes**, ensure these are selected:
   - ✅ `.../auth/userinfo.email`
   - ✅ `.../auth/userinfo.profile`
4. Save changes

## Handling Unverified Emails

### Option 1: Strict (Current Implementation) ✅

**Reject unverified emails entirely:**
```typescript
if (!data.verified_email) {
  throw new Error('Email not verified by Google');
}
```

**Pros:**
- Maximum security
- Prevents account takeover
- Ensures reliable email for communications

**Cons:**
- May reject legitimate users with new accounts
- User must verify email before using app

### Option 2: Allow with Warning (Not Recommended)

If you want to allow unverified emails (NOT RECOMMENDED):

```typescript
// In google-auth.ts
if (!data.verified_email) {
  console.warn('⚠️ Unverified email accepted:', data.email);
  // Continue but mark user account as unverified
}

// Add field to User model
const user = await User.create({
  email: googleUserInfo.email,
  name: googleUserInfo.name,
  emailVerified: googleUserInfo.verified_email, // Track verification status
  picture: googleUserInfo.picture,
});
```

**Risks:**
- Security vulnerability
- Email could be changed by someone else
- Unreliable for password resets or notifications

### Option 3: Manual Verification

Allow unverified emails but require verification:

```typescript
// Accept user but mark as needing verification
if (!data.verified_email) {
  // Create user with unverified flag
  const user = await User.create({
    email: googleUserInfo.email,
    name: googleUserInfo.name,
    emailVerified: false,
    requiresVerification: true,
    picture: googleUserInfo.picture,
  });
  
  // Send verification email
  await sendVerificationEmail(user.email);
  
  // Return with special flag
  return {
    token,
    user,
    requiresEmailVerification: true,
  };
}
```

## Mobile App Error Handling

Handle email validation errors gracefully:

```typescript
const signIn = async () => {
  try {
    // ... Google Sign-In code ...
    
    const response = await fetch(`${BACKEND_API_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: serverAuthCode }),
    });
    
    const data = await response.json();
    
    if (!data.success) {
      // Handle specific error cases
      if (response.status === 403) {
        // Email permission or verification issue
        if (data.error.includes('Email permission')) {
          Alert.alert(
            'Email Permission Required',
            'Please grant email access to sign in.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Try Again', onPress: () => signIn() }
            ]
          );
        } else if (data.error.includes('Email must be verified')) {
          Alert.alert(
            'Email Verification Required',
            'Please verify your email in your Google account settings.',
            [
              { text: 'OK', style: 'default' },
              { 
                text: 'Open Settings', 
                onPress: () => Linking.openURL('https://myaccount.google.com/email')
              }
            ]
          );
        }
      }
      return;
    }
    
    // Success - store token
    await AsyncStorage.setItem('token', data.token);
    // Update state...
  } catch (error) {
    console.error('Sign-in failed:', error);
  }
};
```

## Testing Email Validation

### Test Case 1: Valid Email ✅
```bash
# User with verified Gmail account
# Expected: Success, JWT token returned
```

### Test Case 2: No Email Permission ❌
```bash
# User denies email permission during sign-in
# Expected: 403 error with message about email permission
```

### Test Case 3: Unverified Email ❌
```bash
# User with brand new Google account (email not verified)
# Expected: 403 error with message about email verification
```

## Monitoring

Log email validation failures for monitoring:

```typescript
// In google-auth.ts
if (!data.verified_email) {
  console.error('SECURITY: Unverified email rejected', {
    email: data.email,
    userId: data.id,
    timestamp: new Date().toISOString(),
  });
  throw new Error('Email not verified by Google');
}
```

Consider adding metrics:
- Count of rejected sign-ins due to unverified emails
- Track which validation check fails most often
- Alert if sudden spike in email validation failures

## Recommendations

✅ **Keep strict validation** (current implementation)
- Best for security
- Prevents account takeover
- Ensures reliable user contact info

❌ **Don't allow unverified emails** unless absolutely necessary
- Major security risk
- Unreliable for user communications
- Could lead to account confusion

⚠️ **If you must allow unverified emails:**
- Implement your own verification system
- Limit functionality until verified
- Send verification emails
- Set expiration on unverified accounts

## Related Documentation

- `TROUBLESHOOTING.md` - Common authentication errors
- `README.md` - General setup and configuration
- `REACT_NATIVE_SETUP.md` - Mobile app integration (if exists)
- Google's [Email Verification Docs](https://support.google.com/accounts/answer/183723)

## Summary

**Current behavior:** Backend **strictly requires** verified emails from Google for maximum security.

**User impact:** Users with unverified Google emails cannot sign in until they verify with Google.

**To change behavior:** See Option 2 or 3 above (not recommended without careful consideration).

