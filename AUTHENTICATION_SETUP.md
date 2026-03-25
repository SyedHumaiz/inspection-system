# Admin Authentication System - Setup Guide

## 🚀 Quick Start

### Backend Setup

1. **Install Dependencies**
   ```bash
   cd Backend
   npm install
   ```

2. **Environment Configuration**
   Create `.env` file in Backend directory:
   ```
   MONGO_URI=mongodb://localhost:27017/inspection-system
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   PORT=5000
   NODE_ENV=development
   ```

3. **Start MongoDB**
   Ensure MongoDB is running on your local machine or update MONGO_URI accordingly

4. **Start Backend Server**
   ```bash
   npm run dev
   ```
   Server will run on `http://localhost:5000`

### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd Frontend
   npm install
   ```

2. **Environment Configuration**
   Create `.env.local` file in Frontend directory:
   ```
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   ```

3. **Start Development Server**
   ```bash
   npm run dev
   ```
   Frontend will run on `http://localhost:3000`

---

## 📝 Usage

### Creating Your First Admin Account

1. **Navigate to Signup** → Go to `http://localhost:3000/auth/signup`
2. **Fill in Details:**
   - Full Name
   - Email Address
   - Password (minimum 6 characters)
   - Confirm Password
3. **Click "Create Account"**
4. You'll be redirected to login page

### Admin Login

1. **Navigate to Login** → Go to `http://localhost:3000/auth/login`
2. **Enter Credentials:**
   - Email (the one you registered)
   - Password
3. **Click "Sign In"**
4. You'll be redirected to Admin Dashboard (`/dashboard/admin`)

### Admin Dashboard

Once logged in, you'll see:
- Welcome message with your name
- User information card
- Feature cards (Projects, Managers, Users, Audit Logs, Reports, Settings)
- System status checker
- Logout button

---

## 🏗️ Architecture

### Backend Structure
```
Backend/
├── src/
│   ├── config/
│   │   └── database.ts          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.ts    # Auth logic (signup/login)
│   │   ├── adminController.ts   # Admin operations
│   │   ├── managerController.ts # Manager operations
│   │   └── reportController.ts  # Report operations
│   ├── middleware/
│   │   └── auth.ts              # JWT verification & role checking
│   ├── models/
│   │   ├── Admin.ts
│   │   ├── Manager.ts
│   │   ├── User.ts
│   │   ├── Project.ts
│   │   ├── AuditLog.ts
│   │   └── InspectionReport.ts
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── admin.ts
│   │   ├── manager.ts
│   │   └── reports.ts
│   ├── services/
│   │   └── auditService.ts      # Audit logging
│   └── server.ts                # Express app setup
├── .env
└── package.json
```

### Frontend Structure
```
Frontend/
├── app/
│   ├── auth/
│   │   ├── login/
│   │   │   └── page.tsx         # Login UI
│   │   └── signup/
│   │       └── page.tsx         # Signup UI
│   ├── dashboard/
│   │   └── admin/
│   │       └── page.tsx         # Admin Dashboard (Protected)
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                 # Root redirect page
├── lib/
│   ├── api.ts                   # API client / HTTP wrapper
│   ├── auth.ts                  # Token & user management
│   └── ProtectedRoute.tsx       # Route protection wrapper
├── .env.local
└── package.json
```

---

## 🔐 Authentication Flow

### Signup Flow
```
1. User fills signup form
2. Frontend submits to POST /api/auth/admin/signup
3. Backend:
   - Validates input with Zod
   - Checks if email exists
   - Hashes password with bcrypt
   - Creates Admin document
   - Logs signup action to AuditLog
4. Backend returns success message
5. Frontend redirects to login page
```

### Login Flow
```
1. User enters email & password
2. Frontend submits to POST /api/auth/login
3. Backend:
   - Validates input with Zod
   - Finds admin by email
   - Compares hashed password
   - Generates JWT token (7 days expiry)
   - Logs login action to AuditLog
4. Backend returns token + user info
5. Frontend stores token in localStorage
6. Frontend redirects to /dashboard/admin
```

### Protected Route Flow
```
1. User tries to access /dashboard/admin
2. <ProtectedRoute> component checks:
   - Is token present in localStorage?
   - Is token expired?
3. If valid:
   - Allow access to dashboard
4. If invalid:
   - Clear auth data
   - Redirect to /auth/login
```

---

## 📡 API Endpoints

### Authentication

**POST /api/auth/admin/signup**
```json
Request:
{
  "name": "John Doe",
  "email": "admin@example.com",
  "password": "password123"
}

Response:
{
  "message": "Admin created successfully"
}
```

**POST /api/auth/login**
```json
Request:
{
  "email": "admin@example.com",
  "password": "password123",
  "entityType": "admin"
}

Response:
{
  "token": "eyJhbGc...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "admin@example.com",
    "role": "admin",
    "entityType": "admin"
  }
}
```

---

## 🔒 Security Features

✅ **Password Hashing**
- Passwords hashed with bcrypt (salt rounds: 10)
- Never stored in plain text

✅ **JWT Authentication**
- Tokens signed with JWT_SECRET
- 7-day expiration
- Cannot be tampered with

✅ **Input Validation**
- Zod Schema validation on backend
- Email format validation
- Password length validation

✅ **Protected Routes**
- Frontend checks authentication
- Token expiration checking
- Role-based access control

✅ **Audit Logging**
- All actions logged to AuditLog collection
- Tracks who did what and when
- Includes action details

---

## 🧪 Testing

### Manual Testing with cURL

**Signup**
```bash
curl -X POST http://localhost:5000/api/auth/admin/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Admin",
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Login**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "entityType": "admin"
  }'
```

---

## ⚠️ Important Notes

1. **Change JWT_SECRET in Production**
   - Use a strong, random string
   - Store securely in environment variables
   - Never commit to version control

2. **MongoDB Setup**
   - Install and run MongoDB locally, or
   - Use MongoDB Atlas cloud service
   - Update MONGO_URI in .env accordingly

3. **CORS Configuration**
   - Frontend and Backend run on different ports
   - CORS is enabled in Express for development
   - Update CORS origins in production

4. **Token Storage**
   - Tokens stored in localStorage
   - Consider cookies for production (more secure)
   - Implement token refresh mechanism

5. **Error Handling**
   - Check browser console for errors
   - Check terminal for backend errors
   - Use network tab to inspect API requests

---

## 🐛 Troubleshooting

**"Cannot POST /api/auth/login"**
- Check if backend is running on port 5000
- Verify API_URL is correct in frontend

**"Invalid token" error**
- JWT_SECRET must match between signup and login
- Check if token is expired
- Clear localStorage and try again

**MongoDB Connection Error**
- Ensure MongoDB is running
- Check MONGO_URI in .env
- Verify database name matches

**CORS Error**
- Backend must have cors() middleware
- Check API_URL matches backend URL
- Clear browser cache

---

## 📚 Next Steps

After authentication is working:
1. Build Project Management APIs
2. Build Manager Management System
3. Build User Management System
4. Implement Inspection Report System
5. Build Role-based Dashboards for Managers & Users
6. Deploy to Production

---

## 📞 Support

For issues or questions:
1. Check this README
2. Review error messages in console
3. Verify environment configuration
4. Check MongoDB connection
5. Ensure all dependencies are installed
