import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
  getMyAssignments,
  getMyProject,
  getReportConfig,
  createReport,
  getMyReports,
  requestEditApproval,
  updateReport
} from '../controllers/userController';

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRole(['user']));

// Projects & Assignments
router.get('/assignments', getMyAssignments);
router.get('/my-project', getMyProject);
router.get('/report-configs/:projectId', getReportConfig);

// Reports
router.get('/reports', getMyReports);
router.post('/reports', createReport);
router.put('/reports/:id/request-edit', requestEditApproval);
router.put('/reports/:id', updateReport);

export default router;
