import { Request, Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User';
import InspectionReport from '../models/InspectionReport';
import { AuditService } from '../services/auditService';
import { AuthRequest } from '../middleware/auth';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  projectId: z.string(),
});

const assignUserSchema = z.object({
  userId: z.string(),
  projectId: z.string(),
});

const reviewReportSchema = z.object({
  reportId: z.string(),
  action: z.enum(['approve', 'reject']),
});

export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name, projectId } = createUserSchema.parse(req.body);
    const managerId = req.user!.userId;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: 'User already exists' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      email,
      password: hashedPassword,
      name,
      createdBy: managerId,
      createdByType: 'manager',
      assignedProjects: [projectId],
    });
    await user.save();

    await AuditService.logAction(
      managerId,
      'manager',
      'CREATE_USER',
      'user',
      user._id.toString(),
      `User ${name} created by manager`
    );

    res.status(201).json({ message: 'User created successfully', user: { id: user._id, name, email } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const assignUserToProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId, projectId } = assignUserSchema.parse(req.body);
    const managerId = req.user!.userId;

    await User.findByIdAndUpdate(userId, { $addToSet: { assignedProjects: projectId } });

    await AuditService.logAction(
      managerId,
      'manager',
      'ASSIGN_PROJECT',
      'user',
      userId,
      `User assigned to project`
    );

    res.json({ message: 'User assigned to project successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const reviewReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { reportId, action } = reviewReportSchema.parse(req.body);
    const managerId = req.user!.userId;

    const report = await InspectionReport.findById(reportId);
    if (!report) {
      res.status(404).json({ message: 'Report not found' });
      return;
    }

    report.status = action === 'approve' ? 'approved' : 'rejected';
    report.approvedBy = new mongoose.Types.ObjectId(managerId);
    report.approvedAt = new Date();
    await report.save();

    const auditAction = action === 'approve' ? 'APPROVE_REPORT' : 'REJECT_REPORT';
    const actionText = action === 'approve' ? 'approved' : 'rejected';
    await AuditService.logAction(
      managerId,
      'manager',
      auditAction,
      'report',
      reportId,
      `Report ${actionText}`
    );

    res.json({ message: `Report ${actionText} successfully` });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};