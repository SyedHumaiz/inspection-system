import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
  createManager,
  createUser,
  createProject,
  assignToProject,
  getProjects,
  getManagers,
  getUsers,
  getAdmins,
  updateProject,
  bulkAssignToProject,
  updateManagerStatus,
  updateUserStatus,
} from '../controllers/adminController';

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRole(['admin']));

// Project routes
router.get('/projects', getProjects);
router.post('/projects', createProject);
router.put('/projects/:id', updateProject);
router.post('/projects/assign', bulkAssignToProject);

// Entity routes
router.get('/managers', getManagers);
router.post('/managers/create', createManager);
router.put('/managers/:id/status', updateManagerStatus);

router.get('/users', getUsers);
router.post('/users/create', createUser);
router.put('/users/:id/status', updateUserStatus);

router.get('/admins', getAdmins);

// Legacy single assign routes (deprecated)
router.post('/assign-admin', assignToProject);
router.post('/assign-manager', assignToProject);
router.post('/assign-user', assignToProject);

export default router;