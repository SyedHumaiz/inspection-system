import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
  getReportConfigs,
  createReportConfig,
  updateReportConfig,
  deleteReportConfig,
} from '../controllers/reportConfigController';

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRole(['manager']));

router.get('/', getReportConfigs);
router.post('/', createReportConfig);
router.patch('/:id', updateReportConfig);
router.delete('/:id', deleteReportConfig);

export default router;
