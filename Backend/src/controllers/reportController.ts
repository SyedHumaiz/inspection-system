import { Request, Response } from 'express';
import { z } from 'zod';
import InspectionReport from '../models/InspectionReport';
import { AuditService } from '../services/auditService';
import { AuthRequest } from '../middleware/auth';

const createReportSchema = z.object({
  projectId: z.string(),
  title: z.string().min(1),
  description: z.string().min(1),
  contractorName: z.string().optional(),
});

export const createReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, title, description, contractorName } = createReportSchema.parse(req.body);
    const userId = req.user!.userId;

    const report = new InspectionReport({
      projectId,
      userId,
      title,
      description,
      contractorName,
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

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 15;
    const skip = (page - 1) * limit;

    const query: any = {};

    // Apply text search
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    // Apply filters from query params
    if (req.query.projectId && req.query.projectId !== 'all') {
      query.projectId = req.query.projectId;
    }
    if (req.query.contractorName && req.query.contractorName !== 'all') {
      query.contractorName = req.query.contractorName;
    }
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) {
        query.createdAt.$gte = new Date(req.query.startDate as string);
      }
      if (req.query.endDate) {
        // Include the whole end day
        const end = new Date(req.query.endDate as string);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    // Role-based access control
    if (entityType === 'user') {
      query.userId = userId;
    } else if (entityType === 'manager') {
      // Managers can see reports from their projects
      const Project = require('../models/Project').default;
      const projects = await Project.find({ managerIds: userId }).select('_id');
      const projectIds = projects.map((p: any) => p._id);

      if (!query.projectId) {
        query.projectId = { $in: projectIds };
      } else if (!projectIds.some((id: any) => id.equals(query.projectId))) {
        res.status(403).json({ message: 'Not authorized for this project' });
        return;
      }
    }
    // Admin can see all, so no restriction needed

    const total = await InspectionReport.countDocuments(query);
    const reports = await InspectionReport.find(query)
      .populate('projectId', 'name location')
      .populate('userId', 'name email')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get unique contractor names for the filter dropdown
    const contractors = await InspectionReport.distinct('contractorName', {
      contractorName: { $nin: [null, ''] }
    });

    res.json({
      data: reports,
      total,
      page,
      limit,
      contractors // Send distinct contractors for the frontend filter
    });
  } catch (error) {
    console.error('Error in getReports:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
