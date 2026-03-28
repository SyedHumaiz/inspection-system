import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
  createManager,
  createUser,
  updateUser,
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
  getAvailableManagers,
  getAvailableUsers,
  getProjectById,
  getProjectsByManager,
  assignToProjectDetail,
  unassignFromProject,
} from '../controllers/adminController';
import { getAuditLogs, getAuditLogById } from '../controllers/auditController';

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRole(['admin']));

// Project routes
router.get('/projects', getProjects);
router.get('/managers/:id/projects', getProjectsByManager);
router.post('/projects', createProject);
router.get('/projects/:projectId', getProjectById);
router.put('/projects/:id', updateProject);
router.post('/projects/assign', bulkAssignToProject);
router.get('/projects/:projectId/available-managers', getAvailableManagers);
router.get('/projects/:projectId/available-users', getAvailableUsers);
router.post('/projects/:projectId/assign', assignToProjectDetail);
router.post('/projects/:projectId/unassign', unassignFromProject);

// Audit log routes under admin
router.get('/audit-logs', getAuditLogs);
router.get('/audit-logs/:id', getAuditLogById);

// Entity routes
router.get('/managers', getManagers);
router.post('/managers/create', createManager);
router.put('/managers/:id/status', updateManagerStatus);

router.get('/users', getUsers);
router.get('/managers/:managerId/projects', getProjectsByManager);
router.post('/users/create', createUser);
router.put('/users/:id', updateUser);
router.put('/users/:id/status', updateUserStatus);

router.get('/admins', getAdmins);

// Legacy single assign routes (deprecated)
router.post('/assign-admin', assignToProject);
router.post('/assign-manager', assignToProject);
router.post('/assign-user', assignToProject);

export default router;
