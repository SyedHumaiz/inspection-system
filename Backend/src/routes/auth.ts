import express from 'express';
import { login, adminSignup, logout, getMe } from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

router.post('/login', login);
router.post('/admin/signup', adminSignup);
router.post('/logout', logout);
router.get('/me', authenticateToken, getMe);

export default router;