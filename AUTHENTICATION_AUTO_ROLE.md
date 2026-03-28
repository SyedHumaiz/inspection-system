# Automatic Role Detection Authentication System

## Overview

Updated the authentication system to automatically detect user role based on email and password, eliminating manual role selection during login.

---

## Changes Made

### 1. Backend Changes (authController.ts)

#### Login Schema Update
**Before:**
```typescript
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  entityType: z.enum(['admin', 'manager', 'user']), // ← REMOVED
});
```

**After:**
```typescript
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  // entityType removed - auto-detected from email search
});
```

#### New Helper Function: `findUserByEmail`
```typescript
const findUserByEmail = async (email: string) => {
  // Searches across all collections in priority order:
  // Admin > Manager > User
  
  const admin = await Admin.findOne({ email });
  if (admin) return { user: admin, role: 'admin', entityType: 'admin' };

  const manager = await Manager.findOne({ email });
  if (manager) return { user: manager, role: 'manager', entityType: 'manager' };

  const user = await User.findOne({ email });
  if (user) return { user, role: 'user', entityType: 'user' };

  return null;
};
```

#### Updated Login Logic
**Process:**
1. Parse email and password from request (no entityType)
2. Call `findUserByEmail(email)` to search across all collections
3. If not found, return generic "Invalid credentials" error (security)
4. If found, verify password with bcrypt.compare()
5. Check if account is active
6. Generate JWT with role and entityType
7. Return response with `token` and `role`

**Response Structure:**
```typescript
{
  token: "jwt_token_here",
  role: "admin" | "manager" | "user",
  user: {
    id: user._id,
    name: user.name,
    email: user.email,
    role: "admin" | "manager" | "user",
    entityType: "admin" | "manager" | "user"
  }
}
```

#### Security: Generic Error Messages
- Same error for both "email not found" and "password incorrect"
- Returns: `"Invalid credentials"`
- Prevents account enumeration attacks

#### Email Uniqueness Enforcement
Updated all user creation functions:
- `adminSignup()` - checks admin, manager, and user collections
- `createManager()` - checks admin, manager, and user collections
- `createUser()` - checks admin, manager, and user collections

Each returns: `"Email already in use"` if email exists in any collection

---

### 2. Frontend Changes

#### Login Form (app/auth/login/page.tsx)

**Removed:**
- Role/entityType selector dropdown
- "Sign in as" label with options (Administrator, Manager, User)

**Form now has only:**
- Email input
- Password input
- Login button

**State Update:**
```typescript
// Before:
const [formData, setFormData] = useState({
  email: '',
  password: '',
  entityType: 'admin', // ← REMOVED
});

// After:
const [formData, setFormData] = useState({
  email: '',
  password: '',
});
```

#### Login Handler Update
```typescript
// Before:
const response = await authApi.login(formData.email, formData.password, formData.entityType);
if (formData.entityType === 'admin') router.push('/dashboard/admin');

// After:
const response = await authApi.login(formData.email, formData.password);
if (response.role === 'admin') router.push('/dashboard/admin');
```

#### Role-Based Redirect Logic
```typescript
if (response.role === 'admin') {
  router.push('/dashboard/admin');
} else if (response.role === 'manager') {
  router.push('/dashboard/manager');
} else if (response.role === 'user') {
  router.push('/dashboard/user');
}
```

#### API Call (lib/api.ts)
**Before:**
```typescript
login: async (email: string, password: string, entityType: string = 'admin') => {
  const response = await axiosInstance.post('/auth/login', { email, password, entityType });
  return response.data;
},
```

**After:**
```typescript
login: async (email: string, password: string) => {
  const response = await axiosInstance.post('/auth/login', { email, password });
  return response.data;
},
```

---

## Authentication Flow Diagram

```
User Login Page
    ↓
[Email & Password ONLY]
(no role selection)
    ↓
Frontend API call: POST /auth/login
{ email, password }
    ↓
Backend searchesUser across collections:
  1. Admin collection
  2. Manager collection
  3. User collection
    ↓
User found? → Verify password
    ↓
Password valid?
    ↓
Account active?
    ↓
Generate JWT (includes role & entityType)
    ↓
Return: { token, role, user }
    ↓
Frontend redirects based on role:
  - "admin"   → /dashboard/admin
  - "manager" → /dashboard/manager
  - "user"    → /dashboard/user
```

---

## Key Security Features

### 1. Email Uniqueness
- Email must be unique across ALL collections (Admin, Manager, User)
- Enforced at signup/creation time
- Prevents ambiguous authentication

### 2. No Role Enumeration
- Error message is generic: "Invalid credentials"
- Doesn't reveal which role failed
- Prevents attackers from enumerating valid roles

### 3. Priority-Based Search
- Admin → Manager → User (priority order)
- If same email exists (shouldn't happen), Admin takes precedence
- Deterministic role assignment

### 4. JWT Structure
```typescript
jwt.sign(
  { 
    userId: user._id.toString(), 
    role: "admin|manager|user",
    entityType: "admin|manager|user"
  },
  process.env.JWT_SECRET || 'secret',
  { expiresIn: '24h' }
)
```

---

## Testing Checklist

- [ ] User can login with email + password only (no role selector visible)
- [ ] Admin user logs in → redirects to /dashboard/admin
- [ ] Manager user logs in → redirects to /dashboard/manager
- [ ] Regular user logs in → redirects to /dashboard/user
- [ ] Invalid email → "Invalid credentials" error
- [ ] Wrong password → "Invalid credentials" error
- [ ] Inactive account → "Account is inactive. Contact admin." error
- [ ] Cannot create users with duplicate emails across collections
- [ ] JWT token contains correct role and entityType

---

## Breaking Changes

None - existing token structure and middleware still work. Only additions:
- `role` added to JWT payload (already present in `entityType`)
- `role` added to login response

---

## No Changes To

✅ Dashboard layouts - unchanged
✅ Token structure validation - unchanged (still validates userId, entityType)
✅ Authentication middleware - unchanged
✅ Cookie settings - unchanged
✅ Audit logging - unchanged
✅ Database schemas - unchanged
