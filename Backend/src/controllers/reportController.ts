import { Request, Response } from 'express';
import { z } from 'zod';
import InspectionReport from '../models/InspectionReport';
import { AuditService } from '../services/auditService';
import { AuthRequest } from '../middleware/auth';

const createReportSchema = z.object({
  projectId: z.string(),
  title: z.string().min(1),
  description: z.string().min(1),
});

export const createReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, title, description } = createReportSchema.parse(req.body);
    const userId = req.user!.userId;

    const report = new InspectionReport({
      projectId,
      userId,
      title,
      description,
      status: 'pending',
    });
    await report.save();

    await AuditService.logAction(
      userId,
      'user',
      'CREATE_REPORT',
      'report',
      report._id.toString(),
      `Report ${title} created`
    );

    res.status(201).json({ message: 'Report created successfully', report });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const getReports = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const entityType = req.user!.entityType;

    let reports;
    if (entityType === 'user') {
      reports = await InspectionReport.find({ userId }).populate('projectId', 'name location');
    } else if (entityType === 'manager') {
      // Managers can see reports from their projects
      const User = require('../models/User').default;
      const user = await User.findById(userId);
      reports = await InspectionReport.find({ projectId: { $in: user.assignedProjects } })
        .populate('projectId', 'name location')
        .populate('userId', 'name email');
    } else if (entityType === 'admin') {
      // Admins can see all reports
      reports = await InspectionReport.find({})
        .populate('projectId', 'name location')
        .populate('userId', 'name email')
        .populate('approvedBy', 'name');
    }

    res.json({ reports });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};