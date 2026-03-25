# Construction Inspection System - API Reference

## 🌐 Base URL
```
http://localhost:5000/api
```

---

## 🔑 Authentication Endpoints

### 1. Admin Signup
**POST** `/auth/admin/signup`

Creates a new admin account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response (201):**
```json
{
  "message": "Admin created successfully"
}
```

**Error (400):**
```json
{
  "message": "Admin already exists"
}
```

---

### 2. Login (All Entities)
**POST** `/auth/login`

Login as Admin, Manager, or User.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123",
  "entityType": "admin"
}
```

**Valid entityType values:** `"admin"`, `"manager"`, `"user"`

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "admin@example.com",
    "role": "admin",
    "entityType": "admin"
  }
}
```

**Error (401):**
```json
{
  "message": "Invalid credentials"
}
```

---

## 👑 Admin Endpoints

### 3. Create Manager
**POST** `/admin/managers/create`

Creates a new manager account. Requires admin authentication.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "email": "manager@example.com",
  "password": "password123",
  "name": "Manager Name"
}
```

**Response (201):**
```json
{
  "message": "Manager created successfully",
  "manager": {
    "id": "507f1f77bcf86cd799439012",
    "name": "Manager Name",
    "email": "manager@example.com"
  }
}
```

---

### 4. Create User (by Admin)
**POST** `/admin/users/create`

Creates a new site engineer/user account. Requires admin authentication.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "email": "engineer@example.com",
  "password": "password123",
  "name": "Site Engineer"
}
```

**Response (201):**
```json
{
  "message": "User created successfully",
  "user": {
    "id": "507f1f77bcf86cd799439013",
    "name": "Site Engineer",
    "email": "engineer@example.com"
  }
}
```

---

### 5. Create Project
**POST** `/admin/projects`

Creates a new project. Requires admin authentication.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Downtown Construction",
  "location": "123 Main Street, City, State"
}
```

**Response (201):**
```json
{
  "message": "Project created successfully",
  "project": {
    "_id": "507f1f77bcf86cd799439014",
    "name": "Downtown Construction",
    "location": "123 Main Street, City, State",
    "adminIds": ["507f1f77bcf86cd799439011"],
    "managerIds": [],
    "userIds": [],
    "createdByAdminId": "507f1f77bcf86cd799439011",
    "createdAt": "2024-03-24T10:30:00Z",
    "updatedAt": "2024-03-24T10:30:00Z"
  }
}
```

---

### 6. Assign Admin to Project
**POST** `/admin/projects/assign-admin`

Assigns an admin to a project.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "entityId": "507f1f77bcf86cd799439011",
  "projectId": "507f1f77bcf86cd799439014",
  "entityType": "admin"
}
```

**Response (200):**
```json
{
  "message": "Entity assigned to project successfully"
}
```

---

### 7. Assign Manager to Project
**POST** `/admin/projects/assign-manager`

Assigns a manager to a project.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "entityId": "507f1f77bcf86cd799439012",
  "projectId": "507f1f77bcf86cd799439014",
  "entityType": "manager"
}
```

**Response (200):**
```json
{
  "message": "Entity assigned to project successfully"
}
```

---

### 8. Assign User to Project
**POST** `/admin/projects/assign-user`

Assigns a user (site engineer) to a project.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "entityId": "507f1f77bcf86cd799439013",
  "projectId": "507f1f77bcf86cd799439014",
  "entityType": "user"
}
```

**Response (200):**
```json
{
  "message": "Entity assigned to project successfully"
}
```

---

## 🧑‍💼 Manager Endpoints

### 9. Create User (by Manager)
**POST** `/managers/users/create`

Managers can create users under their projects.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "email": "engineer2@example.com",
  "password": "password123",
  "name": "Site Engineer 2",
  "projectId": "507f1f77bcf86cd799439014"
}
```

**Response (201):**
```json
{
  "message": "User created successfully",
  "user": {
    "id": "507f1f77bcf86cd799439015",
    "name": "Site Engineer 2",
    "email": "engineer2@example.com"
  }
}
```

---

### 10. Assign User to Project
**POST** `/managers/users/assign`

Managers can assign users to their projects.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": "507f1f77bcf86cd799439015",
  "projectId": "507f1f77bcf86cd799439014"
}
```

**Response (200):**
```json
{
  "message": "User assigned to project successfully"
}
```

---

### 11. Review Inspection Report
**POST** `/managers/reports/review`

Managers can approve or reject inspection reports.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "reportId": "507f1f77bcf86cd799439016",
  "action": "approve"
}
```

**Valid actions:** `"approve"` or `"reject"`

**Response (200):**
```json
{
  "message": "Report approved successfully"
}
```

---

## 👷 User (Site Engineer) Endpoints

### 12. Create Inspection Report
**POST** `/reports`

Site engineers can create inspection reports.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "projectId": "507f1f77bcf86cd799439014",
  "title": "Foundation Inspection",
  "description": "Checked foundation depth and concrete quality. All measurements within specifications."
}
```

**Response (201):**
```json
{
  "message": "Report created successfully",
  "report": {
    "_id": "507f1f77bcf86cd799439016",
    "projectId": "507f1f77bcf86cd799439014",
    "userId": "507f1f77bcf86cd799439013",
    "title": "Foundation Inspection",
    "description": "Checked foundation depth and concrete quality. All measurements within specifications.",
    "status": "pending",
    "createdAt": "2024-03-24T11:00:00Z",
    "updatedAt": "2024-03-24T11:00:00Z"
  }
}
```

---

### 13. Get Reports
**GET** `/reports`

Get inspection reports based on user role.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "reports": [
    {
      "_id": "507f1f77bcf86cd799439016",
      "projectId": {
        "_id": "507f1f77bcf86cd799439014",
        "name": "Downtown Construction",
        "location": "123 Main Street, City, State"
      },
      "userId": "507f1f77bcf86cd799439013",
      "title": "Foundation Inspection",
      "description": "Checked foundation depth and concrete quality.",
      "status": "pending",
      "createdAt": "2024-03-24T11:00:00Z"
    }
  ]
}
```

**Note:** Response format varies by role:
- **Users:** See only their own reports
- **Managers:** See reports from their assigned projects
- **Admins:** See all reports

---

## 🔍 Audit Log

All actions are automatically logged to the AuditLog collection with:
- Actor ID & Type (admin, manager, user)
- Action type (CREATE_PROJECT, CREATE_MANAGER, etc.)
- Target type & ID
- Timestamp
- Optional details

---

## ⚠️ Error Responses

### 401 Unauthorized
```json
{
  "message": "Access token required"
}
```

### 403 Forbidden
```json
{
  "message": "Insufficient permissions"
}
```

### 400 Validation Error
```json
{
  "message": "Validation error",
  "errors": [
    {
      "code": "invalid_type",
      "expected": "string",
      "received": "undefined",
      "path": ["email"],
      "message": "Required"
    }
  ]
}
```

### 404 Not Found
```json
{
  "message": "Project not found"
}
```

### 500 Server Error
```json
{
  "message": "Server error"
}
```

---

## 🧪 Testing with Postman/cURL

### Create Admin (Signup)
```bash
curl -X POST http://localhost:5000/api/auth/admin/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@test.com",
    "password": "password123"
  }'
```

### Login as Admin
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "password123",
    "entityType": "admin"
  }'
```

### Create Project (with token)
```bash
curl -X POST http://localhost:5000/api/admin/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "name": "Test Project",
    "location": "Test Location"
  }'
```

---

## 📝 Notes

- All timestamps are in ISO 8601 format (UTC)
- IDs are MongoDB ObjectIds (24-character hex strings)
- Token expiry: 7 days
- All passwords must be minimum 6 characters
- Email validation is performed
- Duplicate emails are prevented
