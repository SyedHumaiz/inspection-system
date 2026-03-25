import express from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth';
import {
  createUser,
  assignUserToProject,
  reviewReport,
} from '../controllers/managerController';

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRole(['manager']));

router.post('/users/create', createUser);
router.post('/users/assign', assignUserToProject);
router.post('/reports/review', reviewReport);

export default router;