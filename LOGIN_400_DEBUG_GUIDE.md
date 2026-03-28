# Login 400 Error Debugging Guide

## Problem
Getting a 400 error when trying to login.

## Root Cause Analysis
The 400 error typically comes from Zod validation errors on the login endpoint. This means the backend is rejecting the request data format.

## Step 1: Prepare Test Data

Run this command to create a test admin account:

```bash
cd Backend
npx ts-node create_test_admin.ts
```

This will create:
- Email: `admin@test.com`
- Password: `Password123!`

## Step 2: Start Backend and Frontend

**Terminal 1 - Backend:**
```bash
cd Backend
npm run dev
# OR
npm start
```

Wait for: `✅ Server running on port 5000`

**Terminal 2 - Frontend:**
```bash
cd Frontend
npm run dev
```

Wait for: local development server running

## Step 3: Debug Login with Browser DevTools

1. Open browser to `http://localhost:3000`
2. Click F12 to open DevTools
3. Go to **Console** tab
4. Try logging in with:
   - Email: `admin@test.com`
   - Password: `Password123!`
5. Look for these sections in the console:

### Look for `[LoginPage]` logs:
```
[LoginPage] ========== LOGIN ATTEMPT START =========
[LoginPage] Form submission: {email: "admin@test.com", passwordLength: 12}
[LoginPage] Raw email value: "admin@test.com"
```

### If error, look for `[LoginPage] ========== LOGIN ERROR DETAILS =========`:
```
[LoginPage] HTTP Status: 400
[LoginPage] Response data: {
  message: "Validation error",
  errors: [...]
}
```

Each error will show:
- `Code`: Error type (e.g., "invalid_string", "too_small")
- `Message`: What's wrong
- `Path`: Which field has the error (email, password)
- `Received`: The actual value sent
- `Expected`: What was expected

## Step 4: Check Backend Console

In the backend console, you should see:

### For successful validation:
```
[AUTH] ========== LOGIN ATTEMPT START ==========
[AUTH] Request body: {
  "email": "admin@test.com",
  "password": "Password123!"
}
[AUTH] Email value: admin@test.com
[AUTH] Password present: true
[AUTH] Password length: 12
[AUTH] Validation passed - Email: admin@test.com
```

### For validation error (400):
```
[AUTH] ========== ZOD VALIDATION ERROR ==========
[AUTH] Total errors: 1
[AUTH] Error 0: invalid_string at email
  Message: Invalid email
  Received: "admin@test.com"
```

## Common Issues

### Email Validation Error
**Problem:** `"code": "invalid_string", "path": "email"`
**Solution:** Make sure email format is correct (contains @). The email input has `type="email"` so browser should validate before sending.

### Password Too Short
**Problem:** `"code": "too_small", "path": "password"`
**Solution:** Password must be at least 6 characters. Default test password is "Password123!" (12 chars) which should work.

### Request Body Empty
**Problem:** `"code": "required", "path": "email"` or `"path": "password"`
**Solution:** The form fields are not being sent to the backend. Check:
1. Frontend `Content-Type` header is `application/json`
2. Axios is properly serializing the data
3. No interceptors are stripping the body

## Testing with curl (Optional)

To test the endpoint directly from command line:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"Password123!"}'
```

Expected success response:
```json
{
  "token": "eyJhbGc...",
  "role": "admin",
  "user": {
    "id": "...",
    "name": "Test Admin",
    "email": "admin@test.com",
    "role": "admin",
    "entityType": "admin"
  }
}
```

Expected 400 error response (with details):
```json
{
  "message": "Validation error",
  "errors": [
    {
      "code": "...",
      "message": "...",
      "path": "email",
      "received": "..."
    }
  ]
}
```

## Logs Summary

All debug logs use prefixes:
- `[LoginPage]` - Frontend React login component
- `[API]` - Frontend axios API client
- `[AUTH]` - Backend authentication controller
- `[REQUEST]` - Backend request middleware

Search for these in the respective consoles (Browser for frontend, Terminal for backend).
