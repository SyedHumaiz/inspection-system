import express from 'express';
import { authenticateToken } from '../middleware/auth';
import { createReport, getReports } from '../controllers/reportController';

const router = express.Router();

router.use(authenticateToken);

router.post('/', createReport);
router.get('/', getReports);

export default router;