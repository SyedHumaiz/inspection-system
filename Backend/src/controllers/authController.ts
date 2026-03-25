import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import Admin from '../models/Admin';
import Manager from '../models/Manager';
import User from '../models/User';
import { AuditService } from '../services/auditService';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  entityType: z.enum(['admin', 'manager', 'user']),
});

const adminSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, entityType } = loginSchema.parse(req.body);

    let user: any = null;
    let role = '';

    if (entityType === 'admin') {
      user = await Admin.findOne({ email });
      role = 'admin';
    } else if (entityType === 'manager') {
      user = await Manager.findOne({ email });
      role = 'manager';
    } else if (entityType === 'user') {
      user = await User.findOne({ email });
      role = 'user';
    }

    if (!user) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    if (user.status === 'inactive') {
      res.status(403).json({ message: 'Account is inactive. Contact admin.' });
      return;
    }

    const token = jwt.sign(
      { userId: user._id.toString(), role, entityType },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '24h' }
    );

    // Log login action
    await AuditService.logAction(
      user._id.toString(),
      entityType,
      'LOGIN',
      entityType,
      user._id.toString(),
      `User ${user.email} logged in`
    );

    // Set HTTP-only cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: false, // dev only
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({ user: { id: user._id, name: user.name, email: user.email, role, entityType } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const adminSignup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = adminSignupSchema.parse(req.body);

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      res.status(400).json({ message: 'Admin already exists' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = new Admin({ email, password: hashedPassword, name });
    await admin.save();

    // Log admin creation
    await AuditService.logAction(
      admin._id.toString(),
      'admin',
      'CREATE_MANAGER', // Since admin creates themselves, but this is signup
      'admin',
      admin._id.toString(),
      `Admin ${name} signed up`
    );

    res.status(201).json({ message: 'Admin created successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    res.clearCookie('token');
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};