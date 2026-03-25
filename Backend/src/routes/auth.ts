import express from 'express';
import { login, adminSignup, logout } from '../controllers/authController';

const router = express.Router();

router.post('/login', login);
router.post('/admin/signup', adminSignup);
router.post('/logout', logout);

export default router;