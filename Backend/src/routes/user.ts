import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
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

// Projects
router.get('/my-project', getMyProject);
router.get('/report-configs/:projectId', getReportConfig);

// Reports
router.get('/reports', getMyReports);
router.post('/reports', createReport);
router.put('/reports/:id/request-edit', requestEditApproval);
router.put('/reports/:id', updateReport);

export default router;
