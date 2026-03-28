import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
  getDashboardStats,
  getUsers,
  createUser,
  assignUserToProject,
  deactivateUser,
  reassignUser,
  getContractors,
  createContractor,
  updateContractor,
  deleteContractor,
  getReports,
  getReviewRequests,
  handleReviewRequest,
  getProjects
} from '../controllers/managerController';


const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRole(['manager']));

// Dashboard
router.get('/dashboard', getDashboardStats);

// Projects
router.get('/projects', getProjects);

// Users
router.get('/users', getUsers);
router.post('/users/create', createUser);
router.post('/users/assign', assignUserToProject);
router.put('/users/:id/deactivate', deactivateUser);
router.put('/users/:id/reassign', reassignUser);

// Contractors
router.get('/contractors', getContractors);
router.post('/contractors', createContractor);
router.put('/contractors/:id', updateContractor);
router.delete('/contractors/:id', deleteContractor);

// Reports
router.get('/reports', getReports);

// Review requests (project-scoped; projectId required)
router.get('/requests', getReviewRequests);
router.get('/review-requests', getReviewRequests);
router.patch('/review-requests/:id', handleReviewRequest);

export default router;

