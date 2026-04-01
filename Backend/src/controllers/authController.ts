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
});

const adminSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

// Helper function to search user across all collections
const findUserByEmail = async (email: string) => {
  // Search in all collections, prioritize Admin > Manager > User
  const admin = await Admin.findOne({ email });
  if (admin) return { user: admin, role: 'admin', entityType: 'admin' };

  const manager = await Manager.findOne({ email });
  if (manager) return { user: manager, role: 'manager', entityType: 'manager' };

  const user = await User.findOne({ email });
  if (user) return { user, role: 'user', entityType: 'user' };

  return null;
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    console.log('[AUTH] ========== LOGIN ATTEMPT START ==========');
    console.log('[AUTH] Request body:', JSON.stringify(req.body, null, 2));
    console.log('[AUTH] Email value:', req.body.email);
    console.log('[AUTH] Password present:', !!req.body.password);
    console.log('[AUTH] Password length:', req.body.password?.length);
    
    const { email, password } = loginSchema.parse(req.body);
    console.log('[AUTH] Validation passed - Email:', email);

    // Search for user across all role collections
    const result = await findUserByEmail(email);

    if (!result) {
      console.log('[AUTH] User not found for email:', email);
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    const { user, role, entityType } = result;

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      console.log('[AUTH] Password mismatch for user:', email);
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    if ((user as any).status === 'inactive') {
      console.log('[AUTH] Inactive account login attempt:', email);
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
      entityType as any,
      'LOGIN',
      entityType as any,
      user._id.toString(),
      `User ${user.email} logged in`
    );

    // Set HTTP-only cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    console.log('[AUTH] Login successful for:', email);

    // For users, include assignment count to guide frontend routing
    let responseData: any = {
      token,
      role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role,
        entityType
      }
    };

    // If it's a user, include assignment information
    if (entityType === 'user') {
      const userDoc = user as any;
      const assignmentCount = (userDoc.assignments?.length || 0) > 0 
        ? userDoc.assignments.length 
        : (userDoc.projectId ? 1 : 0);
      
      responseData.assignmentCount = assignmentCount;
      responseData.hasMultipleAssignments = assignmentCount > 1;
      
      // If single assignment, return the project info for auto-selection
      if (assignmentCount === 1) {
        if (userDoc.assignments?.length === 1) {
          responseData.defaultProject = {
            projectId: userDoc.assignments[0].projectId,
            projectName: null // Will be populated on frontend
          };
        } else if (userDoc.projectId) {
          responseData.defaultProject = {
            projectId: userDoc.projectId,
            projectName: null
          };
        }
      }
    }

    res.json(responseData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('[AUTH] ========== ZOD VALIDATION ERROR ==========');
      console.error('[AUTH] Total errors:', error.errors.length);
      error.errors.forEach((e: any, idx) => {
        console.error(`[AUTH] Error ${idx}: ${e.code} at ${e.path.join(".")}`);
        console.error(`  Message: ${e.message}`);
        console.error(`  Received: ${JSON.stringify(e.received)}`);
      });
      res.status(400).json({ 
        message: 'Validation error', 
        errors: error.errors.map((e: any) => ({
          code: e.code,
          message: e.message,
          path: e.path.join('.'),
          received: e.received
        }))
      });
    } else {
      console.error('[AUTH] Unexpected error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const adminSignup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = adminSignupSchema.parse(req.body);

    // Check email across ALL collections for uniqueness
    const adminWithEmail = await Admin.findOne({ email });
    const managerWithEmail = await Manager.findOne({ email });
    const userWithEmail = await User.findOne({ email });

    if (adminWithEmail || managerWithEmail || userWithEmail) {
      res.status(400).json({ message: 'Email already in use' });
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

export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    // The authenticateToken middleware would have already set req.user
    const authReq = req as any; // Cast for user property mapped by middleware
    if (!authReq.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }
    
    // We can fetch the latest user info from the database to ensure they hadn't been deactivated
    const { userId, entityType } = authReq.user;
    let user: any = null;
    let role = authReq.user.role;
    
    if (entityType === 'admin') user = await Admin.findById(userId);
    else if (entityType === 'manager') user = await Manager.findById(userId);
    else if (entityType === 'user') user = await User.findById(userId);

    if (!user || user.status === 'inactive') {
      res.clearCookie('token');
      res.status(401).json({ message: 'User not found or inactive' });
      return;
    }

    res.json({ 
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role, 
        entityType 
      } 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};