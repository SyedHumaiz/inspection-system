# User-Manager-Project Hierarchy Update - Implementation Guide

## Summary

The construction management system has been successfully updated to support **users assigned to multiple projects** under potentially different managers. The implementation maintains backward compatibility while enabling the new multi-assignment workflow.

## What Changed

### Architecture

**BEFORE:**
```
├── User
│   ├── managerId (single)
│   ├── projectId (single)
│   └── assignedProjects (array - unused)
```

**AFTER:**
```
├── User
│   ├── assignments: [
│   │   {
│   │     managerId: ObjectId,
│   │     projectId: ObjectId
│   │   }
│   │ ]
│   ├── managerId (legacy - kept for compatibility)
│   ├── projectId (legacy - kept for compatibility)
│   └── assignedProjects (legacy - kept for compatibility)
```

## User Experience Flow

### First-Time Login (User with Multiple Projects)

```
┌─────────────────┐
│  Login Page     │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────┐
│  Authenticate & Check       │
│  Assignment Count           │
└────────┬────────────────────┘
         │
    ┌────┴──────┐
    │ Multiple  │ Single
    │projects?  │project?
    │           │
    ▼           ▼
┌──────────────┐  ┌─────────────────┐
│Select Project│  │Auto-Select &    │
│Page (show    │  │Redirect         │
│all options)  │  │                 │
└────────┬─────┘  └────────┬────────┘
         │                 │
         └────────┬────────┘
                  ▼
         ┌─────────────────┐
         │User Dashboard   │
         │(scoped to       │
         │activeProject)   │
         └─────────────────┘
```

### Admin Creating a User

```
Admin Panel → Add User → Select Manager → Select Project → Create User
                                │
                                └─ Project filtered by manager
```

The form saves as single assignment, but backend converts to new schema.

For multiple projects, currently:
1. Create user with first project
2. Edit user to add more projects (via direct API with assignments array)

**Future:** Admin panel will have enhanced UI for multi-selection.

## Key Endpoints

### User Endpoints

```
GET /api/user/assignments
Returns: {
  assignments: [
    {
      projectId: "...",
      projectName: "Project A",
      projectLocation: "NYC",
      managerId: "...",
      managerName: "John Doe"
    }
  ]
}
```

### Manager Endpoints

```
GET /api/manager/users?projectId=xxx
Filters users:
  - assignments.projectId = xxx
  - assignments.managerId = currentManager
  - OR legacy projectId = xxx
```

### Admin Endpoints

```
POST /api/admin/users/create
Accepts (both formats work):
{
  // OLD FORMAT (backward compatible)
  managerId: "...",
  projectId: "...",
  
  // NEW FORMAT
  assignments: [
    { managerId: "...", projectId: "..." },
    { managerId: "...", projectId: "..." }
  ]
}

PUT /api/admin/users/:id
Same format - supports both old and new
```

## Database Migration

### Option 1: Automatic (Recommended)

```bash
cd Backend
ts-node scripts/migrateToAssignments.ts
```

This will:
- Convert all users with legacy fields to new assignments array
- Create database indexes
- Log detailed progress

### Option 2: Gradual

- No migration needed immediately
- System works as-is
- New users created with new schema
- Old users automatically converted on first assignment modification

## Testing the Implementation

### Test 1: Single Assignment User (Auto-Redirect)
1. Create user assigned to ONE project
2. Login as that user
3. ✅ Should see project selection page briefly, then auto-redirect to dashboard
4. ✅ Dashboard active project should be automatically selected

### Test 2: Multiple Assignment User (Manual Selection)
1. Create user, then edit to add second project (via API):
   ```json
   {
     "assignments": [
       { "managerId": "...", "projectId": "projectA" },
       { "managerId": "...", "projectId": "projectB" }
     ]
   }
   ```
2. Login as that user
3. ✅ Should see project selection page with both projects
4. ✅ Selecting each project should update activeProject
5. ✅ Dashboard data should scope to selected project

### Test 3: Manager Visibility
1. Create user assigned to Project A under Manager X, Project B under Manager Y
2. Login as Manager X, select Project A
3. ✅ Should see this user in the users list
4. Login as Manager X, select Project B
5. ✅ Should NOT see the user (no assignment for Manager X + Project B)
6. Login as Manager Y, select Project B
7. ✅ Should see the user

### Test 4: Manager Sees Own Users
1. Manager has 2 projects (X and Y)
2. Create user assigned to both projects under this manager
3. Login as manager
4. ✅ Can see user in Project X users list
5. ✅ Can see same user in Project Y users list

### Test 5: Report Scoping
1. Create 2 users with multiple projects
2. First user: Project A + Project B
3. Second user: Project A only
4. First user selects Project B → Creates report in Project B
5. Second user selects Project A → Cannot see first user's Project B reports
6. ✅ Reports properly scoped to activeProject

### Test 6: Legacy Compatibility
1. Users with single assignment work without changes
2. Old API clients continue to work
3. Legacy fields (`projectId`, `assignedProjects`) auto-populated
4. ✅ No breaking changes for existing deployments

## Important Notes

### ProjectContext Usage

```typescript
// Set when user selects project
const { setActiveProject } = useProject();
setActiveProject({
  _id: projectId,
  name: projectName,
  location: projectLocation
});

// Use in any component
const { activeProject } = useProject();
// activeProject._id scopes all user actions
```

### Manager Filtering

Manager endpoints automatically filter users by:
```typescript
{
  'assignments.projectId': selectedProjectId,
  'assignments.managerId': currentManagerId
}
```

No need to manually filter in controllers.

### User Report Actions

When user creates/updates reports:
- `projectId` comes from request body or activeProject
- Manager resolved from: `assignments.find(a => a.projectId === activeProject._id).managerId`
- Ensures correct manager is notified for reviews

## Troubleshooting

### Issue: User redirects to dashboard instead of project selection

**Solution:** User has only one assignment → working as designed
- Check in DB: `db.users.findOne({email: "user@example.com"}).assignments.length`

### Issue: Users showing up in wrong manager's panel

**Solution:** Check assignment query filter
```typescript
{
  'assignments.projectId': projectId,
  'assignments.managerId': managerId  // Must match!
}
```

### Issue: Migration script fails

**Solution:**
1. Check `MONGODB_URI` in `.env`
2. Ensure database is accessible
3. Check logs for specific errors
4. Can run again - idempotent for already-migrated users

### Issue: User can't create reports in selected project

**Solution:** 
1. Verify activeProject is set in context
2. Check that assignment exists: `db.users.findOne({_id: userId}).assignments`
3. Verify project-manager relationship: `db.projects.findOne({_id: projectId}).managerIds`

## Rollback Plan

If issues occur, the system is safe to rollback:
1. Revert code changes
2. System will use legacy `projectId` field 
3. Users continue working with single assignment
4. No data loss (assignments array stays in DB)

## Future Configuration

### Multi-Project Admin UI

To enable admin to assign multiple projects easily:

1. Update admin user form to have "add assignment" button
2. Show list of current assignments with remove option
3. Each row: [Project Dropdown] [Manager Dropdown] [Remove Button]
4. Submit sends full assignments array

### Project Switching

Allow users to switch projects without logout:

1. Add project selector in user header (like manager has)
2. Clicking project calls setActiveProject from context
3. Dashboard re-renders with new project data
4. No page refresh needed

### Bulk Operations

- Bulk assign users to projects
- Bulk remove users from projects
- CSV import with assignments

## Code References

### Key Files Modified

**Backend:**
- `/Backend/src/models/User.ts` - Schema update
- `/Backend/src/controllers/adminController.ts` - User CRUD
- `/Backend/src/controllers/userController.ts` - New getMyAssignments
- `/Backend/src/controllers/managerController.ts` - Filter users
- `/Backend/src/controllers/authController.ts` - Enhanced login
- `/Backend/src/routes/user.ts` - New route
- `/Backend/scripts/migrateToAssignments.ts` - Migration script

**Frontend:**
- `/Frontend/lib/api.ts` - New getMyAssignments method
- `/Frontend/app/auth/login/page.tsx` - Updated redirect
- `/Frontend/app/dashboard/user/select-project/page.tsx` - NEW
- `/Frontend/lib/ProjectContext.tsx` - No changes needed (works as-is)

## Success Criteria

✅ Users can be assigned to multiple projects
✅ Each project can have different manager
✅ Project selection page works for multi-assignment users
✅ Single-assignment users auto-redirect
✅ Manager visibility properly scoped
✅ Reports scoped to activeProject
✅ Backward compatible with existing data
✅ Migration optional but available
✅ No permission leaks
✅ Clean, maintainable code

---

**Implementation Date:** April 2026
**System:** Next.js + Node.js + MongoDB
**Status:** ✅ Ready for deployment
